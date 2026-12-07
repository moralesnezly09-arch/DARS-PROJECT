const express = require("express");

const Paper = require("../models/Paper");
const User = require("../models/User");
const Colloquium = require("../models/Colloquium");

const { protect, adminOnly } = require("../middleware/auth");

const CICS_PROGRAMS = ["BSIT", "BSIS"];

const router = express.Router();

const lastSixMonths = () => {
  const now = new Date();
  const months = [];

  for (let i = 5; i >= 0; i--) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);

    months.push({
      start,
      end,
      label: start.toLocaleString("en-US", { month: "short" }),
    });
  }

  return months;
};

/* =========================================
   ADMIN ANALYTICS SUMMARY (WITH YEAR / SEMESTER / PROGRAM FILTERS)
   GET /api/analytics/summary
========================================= */

router.get("/summary", protect, adminOnly, async (req, res) => {
  try {
    const { year, semester, program } = req.query;

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const months = lastSixMonths();

    const paperMatch = {
      status: "approved",
      course: { $in: CICS_PROGRAMS },
    };

    if (year && Number.isInteger(Number(year))) {
      paperMatch.year = Number(year);
    }
    if (semester && String(semester).trim()) {
      paperMatch.semester = String(semester).trim();
    }
    if (program && CICS_PROGRAMS.includes(String(program).trim().toUpperCase())) {
      paperMatch.course = String(program).trim().toUpperCase();
    }

    const [
      totalPapers,
      pendingPapersCount,
      totalStudents,
      newStudentsThisMonth,
      facultyCount,
      colloquiumCount,
      bookmarksResult,
      byCourse,
      byYear,
      bySemester,
      mostBookmarked,
      studentsByProgram,
      recentStudents,
      recentPapers,
      monthly,
    ] = await Promise.all([
      Paper.countDocuments(paperMatch),
      Paper.countDocuments({ status: "pending" }),
      User.countDocuments({
        role: "student",
        program: { $in: CICS_PROGRAMS },
      }),
      User.countDocuments({
        role: "student",
        program: { $in: CICS_PROGRAMS },
        createdAt: { $gte: startOfMonth },
      }),
      User.countDocuments({ role: "faculty" }),
      Colloquium.countDocuments(),

      User.aggregate([
        { $match: { role: "student", program: { $in: CICS_PROGRAMS } } },
        { $unwind: "$bookmarks" },
        {
          $lookup: {
            from: "papers",
            localField: "bookmarks",
            foreignField: "_id",
            as: "paper",
          },
        },
        { $unwind: "$paper" },
        {
          $match: {
            "paper.status": "approved",
            "paper.course": { $in: CICS_PROGRAMS },
          },
        },
        { $count: "total" },
      ]),

      Paper.aggregate([
        { $match: paperMatch },
        { $group: { _id: "$course", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      Paper.aggregate([
        { $match: paperMatch },
        { $group: { _id: "$year", count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),

      Paper.aggregate([
        { $match: paperMatch },
        { $group: { _id: "$semester", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      User.aggregate([
        { $match: { role: "student", program: { $in: CICS_PROGRAMS } } },
        { $unwind: "$bookmarks" },
        {
          $lookup: {
            from: "papers",
            localField: "bookmarks",
            foreignField: "_id",
            as: "paper",
          },
        },
        { $unwind: "$paper" },
        {
          $match: {
            "paper.status": "approved",
            "paper.course": { $in: CICS_PROGRAMS },
          },
        },
        {
          $group: {
            _id: "$bookmarks",
            count: { $sum: 1 },
            paper: { $first: "$paper" },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 5 },
        {
          $project: {
            count: 1,
            title: "$paper.title",
            author: "$paper.author",
          },
        },
      ]),

      User.aggregate([
        { $match: { role: "student", program: { $in: CICS_PROGRAMS } } },
        { $group: { _id: "$program", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      User.find({
        role: "student",
        program: { $in: CICS_PROGRAMS },
      })
        .sort({ createdAt: -1 })
        .limit(5)
        .select("name program year profilePicture createdAt"),

      Paper.find(paperMatch)
        .sort({ createdAt: -1 })
        .limit(5)
        .select("title author year course semester createdAt"),

      Promise.all(
        months.map(async (month) => {
          const [students, papers] = await Promise.all([
            User.countDocuments({
              role: "student",
              program: { $in: CICS_PROGRAMS },
              createdAt: { $gte: month.start, $lt: month.end },
            }),
            Paper.countDocuments({
              ...paperMatch,
              createdAt: { $gte: month.start, $lt: month.end },
            }),
          ]);

          return {
            month: month.label,
            students,
            papers,
          };
        })
      ),
    ]);

    return res.json({
      totalPapers,
      pendingPapersCount,
      totalStudents,
      newStudentsThisMonth,
      facultyCount,
      colloquiumCount,
      totalBookmarks: bookmarksResult[0]?.total || 0,
      byCourse: byCourse.map((item) => ({
        course: item._id || "Unspecified",
        count: item.count,
      })),
      byYear: byYear.map((item) => ({
        year: item._id,
        count: item.count,
      })),
      bySemester: bySemester.map((item) => ({
        semester: item._id || "Unspecified",
        count: item.count,
      })),
      mostBookmarked: mostBookmarked.map((paper) => ({
        id: paper._id,
        title: paper.title,
        author: paper.author,
        count: paper.count,
      })),
      studentsByProgram: studentsByProgram.map((item) => ({
        program: item._id,
        count: item.count,
      })),
      recentStudents: recentStudents.map((student) => ({
        id: student._id,
        name: student.name,
        program: student.program,
        year: student.year,
        profilePicture: student.profilePicture,
        createdAt: student.createdAt,
      })),
      recentPapers: recentPapers.map((paper) => ({
        id: paper._id,
        title: paper.title,
        author: paper.author,
        year: paper.year,
        course: paper.course,
        semester: paper.semester,
        createdAt: paper.createdAt,
      })),
      monthly,
    });
  } catch (error) {
    console.error("Analytics summary error:", error.message);
    return res.status(500).json({
      message: "Server error.",
      error: error.message,
    });
  }
});

module.exports = router;
