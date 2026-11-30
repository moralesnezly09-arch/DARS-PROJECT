const express = require("express");
const Paper = require("../models/Paper");
const User = require("../models/User");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

// The last 6 calendar months, oldest first (e.g. Apr, May, Jun, ...).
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

// GET /api/analytics/summary  (ADMIN ONLY)
router.get("/summary", protect, adminOnly, async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const months = lastSixMonths();

    const [
      totalPapers,
      totalStudents,
      newStudentsThisMonth,
      viewsResult,
      bookmarksResult,
      byCourse,
      byYear,
      topKeywords,
      mostViewed,
      mostBookmarked,
      studentsByProgram,
      recentStudents,
      monthly,
    ] = await Promise.all([
      Paper.countDocuments({ status: "approved" }),
      User.countDocuments({ role: "student" }),
      User.countDocuments({ role: "student", createdAt: { $gte: startOfMonth } }),

      // Total views across all approved papers
      Paper.aggregate([
        { $match: { status: "approved" } },
        { $group: { _id: null, total: { $sum: "$viewCount" } } },
      ]),

      // Total number of bookmarks saved by all users
      User.aggregate([
        {
          $group: {
            _id: null,
            total: { $sum: { $size: { $ifNull: ["$bookmarks", []] } } },
          },
        },
      ]),

      // Papers per program
      Paper.aggregate([
        { $match: { status: "approved" } },
        { $group: { _id: "$course", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      // Papers per year
      Paper.aggregate([
        { $match: { status: "approved" } },
        { $group: { _id: "$year", count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),

      // Most common keywords
      Paper.aggregate([
        { $match: { status: "approved" } },
        { $unwind: "$keywords" },
        { $group: { _id: { $toLower: "$keywords" }, count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 12 },
      ]),

      // Top 5 most viewed papers
      Paper.find({ status: "approved" })
        .sort({ viewCount: -1 })
        .limit(5)
        .select("title author viewCount"),

      // Top 5 most bookmarked papers
      User.aggregate([
        { $unwind: "$bookmarks" },
        { $group: { _id: "$bookmarks", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: "papers",
            localField: "_id",
            foreignField: "_id",
            as: "paper",
          },
        },
        { $unwind: "$paper" },
        { $project: { count: 1, title: "$paper.title", author: "$paper.author" } },
      ]),

      // Students per program (blank program shows as "Not set")
      User.aggregate([
        { $match: { role: "student" } },
        {
          $group: {
            _id: {
              $cond: [{ $eq: [{ $ifNull: ["$program", ""] }, ""] }, "Not set", "$program"],
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
      ]),

      // 5 newest students
      User.find({ role: "student" })
        .sort({ createdAt: -1 })
        .limit(5)
        .select("name program year profilePicture createdAt"),

      // New students and new papers for each of the last 6 months
      Promise.all(
        months.map(async (m) => ({
          month: m.label,
          students: await User.countDocuments({
            role: "student",
            createdAt: { $gte: m.start, $lt: m.end },
          }),
          papers: await Paper.countDocuments({
            createdAt: { $gte: m.start, $lt: m.end },
          }),
        }))
      ),
    ]);

    res.json({
      totalPapers,
      totalStudents,
      newStudentsThisMonth,
      totalViews: viewsResult[0]?.total || 0,
      totalBookmarks: bookmarksResult[0]?.total || 0,
      byCourse: byCourse.map((c) => ({ course: c._id || "Unspecified", count: c.count })),
      byYear: byYear.map((y) => ({ year: y._id, count: y.count })),
      topKeywords: topKeywords.map((k) => ({ keyword: k._id, count: k.count })),
      mostViewed: mostViewed.map((p) => ({
        id: p._id,
        title: p.title,
        author: p.author,
        viewCount: p.viewCount,
      })),
      mostBookmarked: mostBookmarked.map((p) => ({
        id: p._id,
        title: p.title,
        author: p.author,
        count: p.count,
      })),
      studentsByProgram: studentsByProgram.map((p) => ({ program: p._id, count: p.count })),
      recentStudents: recentStudents.map((s) => ({
        id: s._id,
        name: s.name,
        program: s.program,
        year: s.year,
        profilePicture: s.profilePicture,
        createdAt: s.createdAt,
      })),
      monthly,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error.", error: error.message });
  }
});

module.exports = router;