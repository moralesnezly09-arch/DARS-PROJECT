const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const fs = require("fs");

const Paper = require("../models/Paper");
const User = require("../models/User");
const Notification = require("../models/Notification");

const {
  protect,
  adminOnly,
  reviewerOrAdmin,
} = require("../middleware/auth");
const {
  uploadPaperFields,
  cleanupFiles,
  unlinkPublicUpload,
} = require("../middleware/upload");
const {
  isCicsProgram,
  normalizeProgram,
} = require("../constants/academic");
const {
  findRelatedStudies,
  detectDuplicatePaper,
} = require("../services/similarityService");
const { recordAudit } = require("../utils/auditLogger");

const router = express.Router();

const stripBinaryFields = (paperDoc) => {
  if (!paperDoc) return paperDoc;
  const obj =
    typeof paperDoc.toObject === "function"
      ? paperDoc.toObject()
      : { ...paperDoc };
  delete obj.fileData;
  delete obj.approvalSheetData;
  return obj;
};

const toSafeDownloadName = (name, fallback) =>
  String(name || fallback)
    .replace(/[\r\n"\\]/g, "_")
    .trim() || fallback;

const attachBookmarkFlag = (paperDoc, bookmarkIdSet) => {
  const paper = stripBinaryFields(paperDoc);
  paper.isBookmarked = bookmarkIdSet.has(paper._id.toString());
  return paper;
};

/* =========================================
   AI SIMILARITY & DUPLICATE CHECK
   POST /api/papers/check-similarity
========================================= */

router.post("/check-similarity", protect, async (req, res) => {
  try {
    const { title = "", abstract = "", keywords = "", course = "", excludeId } =
      req.body;

    if (!String(title).trim() && !String(abstract).trim()) {
      return res.json({
        duplicateCheck: { isDuplicate: false, conflictPaper: null },
        relatedStudies: [],
      });
    }

    const approvedPapers = await Paper.find({
      status: "approved",
      course: { $in: ["BSIT", "BSIS"] },
    }).select("title author year course semester abstract keywords");

    const duplicateCheck = detectDuplicatePaper(
      title,
      abstract,
      approvedPapers,
      excludeId || null
    );

    const parsedKeywords = Array.isArray(keywords)
      ? keywords
      : String(keywords)
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean);

    const relatedStudies = findRelatedStudies(
      {
        _id: excludeId || undefined,
        title,
        abstract,
        keywords: parsedKeywords,
        course,
      },
      approvedPapers,
      5
    );

    return res.json({
      duplicateCheck,
      relatedStudies,
    });
  } catch (error) {
    console.error("AI similarity check error:", error.message);
    return res.status(500).json({
      message: "Unable to analyze related studies.",
      error: error.message,
    });
  }
});

/* =========================================
   STUDENT / FACULTY RESEARCH SUBMISSION
   POST /api/papers/submit
========================================= */

router.post("/submit", protect, uploadPaperFields, async (req, res) => {
  try {
    const {
      title,
      author,
      year,
      course,
      semester,
      adviser,
      abstract,
      keywords,
      submissionType,
    } = req.body;

    const paperFile = req.files?.file?.[0];
    const approvalSheetFile = req.files?.approvalSheet?.[0];

    if (!paperFile) {
      cleanupFiles(req.files);
      return res.status(400).json({
        message: "A PDF file of the research paper is required.",
      });
    }

    const stage = submissionType === "proposal" ? "proposal" : "final";
    if (stage === "final" && !approvalSheetFile) {
      cleanupFiles(req.files);
      return res.status(400).json({
        message:
          "Please attach your signed Approval Sheet to confirm the study is defended and final.",
      });
    }

    const normalizedCourse = normalizeProgram(course);
    if (!isCicsProgram(normalizedCourse)) {
      cleanupFiles(req.files);
      return res.status(400).json({
        message: "Select a valid CICS program: BSIT or BSIS.",
      });
    }

    if (!title?.trim() || !author?.trim() || !year || !abstract?.trim()) {
      cleanupFiles(req.files);
      return res.status(400).json({
        message: "Title, author, publication year, and abstract are required.",
      });
    }

    // Check against existing approved papers to prevent duplicate systems
    const approvedPapers = await Paper.find({
      status: "approved",
      course: { $in: ["BSIT", "BSIS"] },
    }).select("title author year course abstract keywords");

    const duplicateCheck = detectDuplicatePaper(
      title,
      abstract,
      approvedPapers
    );

    if (duplicateCheck.isDuplicate) {
      cleanupFiles(req.files);
      return res.status(409).json({
        message: `Submission blocked: ${duplicateCheck.reason}`,
        conflictPaper: duplicateCheck.conflictPaper,
      });
    }

    const paperId = new mongoose.Types.ObjectId();

    const newPaper = await Paper.create({
      _id: paperId,
      title: title.trim(),
      author: author.trim(),
      year: Number(year),
      college: "CICS",
      course: normalizedCourse,
      semester: String(semester || "1st Semester").trim(),
      adviser: String(adviser || "").trim(),
      abstract: abstract.trim(),
      keywords: keywords
        ? String(keywords)
            .split(",")
            .map((k) => k.trim())
            .filter(Boolean)
        : [],
      filePath: `/api/papers/${paperId}/file`,
      approvalSheetPath: approvalSheetFile
        ? `/api/papers/${paperId}/approval-sheet`
        : "",
      fileData: {
        data: paperFile.buffer,
        contentType: paperFile.mimetype || "application/pdf",
        fileName: paperFile.originalname || "research-paper.pdf",
      },
      ...(approvalSheetFile
        ? {
            approvalSheetData: {
              data: approvalSheetFile.buffer,
              contentType: approvalSheetFile.mimetype || "application/pdf",
              fileName: approvalSheetFile.originalname || "approval-sheet.pdf",
            },
          }
        : {}),
      submissionType: stage,
      uploadedBy: req.user.id,
      status: "pending",
    });

    // Notify Admins and Authorized Faculty Reviewers
    try {
      const reviewers = await User.find({
        $or: [
          { role: "admin" },
          { role: "faculty", isAuthorizedReviewer: true },
        ],
      }).select("_id role");

      if (reviewers.length > 0) {
        await Notification.insertMany(
          reviewers.map((rev) => ({
            recipient: rev._id,
            type: "paper_submitted",
            student: req.user.id,
            paper: newPaper._id,
            title: "New Research Submission for Approval",
            message: `"${newPaper.title}" (${newPaper.course}) was submitted and awaits review.`,
            link: rev.role === "admin" ? "/admin/papers" : "/faculty/reviews",
          }))
        );
      }
    } catch (notifErr) {
      console.error("Submission notification error:", notifErr.message);
    }

    await recordAudit({
      req,
      action: "PAPER_SUBMITTED",
      category: "paper",
      severity: "info",
      targetType: "Paper",
      targetId: newPaper._id,
      targetLabel: newPaper.title,
      details: `${stage.toUpperCase()} submission for ${normalizedCourse} (${year}) queued for review.`,
    });

    return res.status(201).json({
      message:
        "Research paper submitted for administrator or faculty reviewer approval.",
      paper: stripBinaryFields(newPaper),
    });
  } catch (error) {
    console.error("Student submission error:", error.message);
    cleanupFiles(req.files);
    return res.status(500).json({
      message: "Submission failed.",
      error: error.message,
    });
  }
});

/* =========================================
   GET CURRENT USER'S SUBMISSIONS
   GET /api/papers/my-submissions
========================================= */

router.get("/my-submissions", protect, async (req, res) => {
  try {
    const papers = await Paper.find({ uploadedBy: req.user.id })
      .populate("reviewedBy", "name role academicRank")
      .sort({ createdAt: -1 });

    return res.json(papers);
  } catch (error) {
    return res.status(500).json({
      message: "Unable to load your submissions.",
      error: error.message,
    });
  }
});

/* =========================================
   REVIEW QUEUE (ADMIN & AUTHORIZED FACULTY)
   GET /api/papers/review/queue
========================================= */

router.get("/review/queue", protect, reviewerOrAdmin, async (req, res) => {
  try {
    const [allPapers, approvedPapers] = await Promise.all([
      Paper.find()
        .populate("uploadedBy", "name email studentId program role")
        .populate("reviewedBy", "name role academicRank")
        .sort({ createdAt: -1 }),
      Paper.find({
        status: "approved",
        course: { $in: ["BSIT", "BSIS"] },
      }).select("title author year course abstract keywords"),
    ]);

    const enriched = allPapers.map((doc) => {
      const obj = doc.toObject();
      if (obj.status === "pending") {
        obj.duplicateCheck = detectDuplicatePaper(
          obj.title,
          obj.abstract,
          approvedPapers,
          obj._id
        );
      }
      return obj;
    });

    return res.json(enriched);
  } catch (error) {
    return res.status(500).json({
      message: "Unable to load review queue.",
      error: error.message,
    });
  }
});

/* =========================================
   APPROVE OR DECLINE SUBMISSION
   PATCH /api/papers/:id/review
========================================= */

router.patch(
  "/:id/review",
  protect,
  reviewerOrAdmin,
  async (req, res) => {
    try {
      const { action, remarks = "" } = req.body;
      if (!["approve", "decline"].includes(action)) {
        return res.status(400).json({
          message: "Invalid action. Choose 'approve' or 'decline'.",
        });
      }

      const paper = await Paper.findById(req.params.id);
      if (!paper) {
        return res.status(404).json({ message: "Paper not found." });
      }

      if (action === "approve") {
        // Check duplicate rule before approving
        const approvedPapers = await Paper.find({
          status: "approved",
          course: { $in: ["BSIT", "BSIS"] },
        }).select("title author year course abstract keywords");

        const duplicateCheck = detectDuplicatePaper(
          paper.title,
          paper.abstract,
          approvedPapers,
          paper._id
        );

        if (duplicateCheck.isDuplicate) {
          return res.status(409).json({
            message: `Cannot approve: ${duplicateCheck.reason}`,
            conflictPaper: duplicateCheck.conflictPaper,
          });
        }

        if (paper.submissionType === "final" && !paper.approvalSheetPath) {
          return res.status(400).json({
            message:
              "Cannot approve final study: the student has not attached an Approval Sheet.",
          });
        }

        paper.status = "approved";
        paper.reviewedBy = req.user.id;
        paper.reviewedAt = new Date();
        paper.reviewRemarks = String(remarks || "").trim();
        await paper.save();

        try {
          if (paper.uploadedBy) {
            await Notification.create({
              recipient: paper.uploadedBy,
              type: "paper_approved",
              paper: paper._id,
              title: "Research Paper Approved",
              message: `Your submission "${paper.title}" has been approved and published to the CICS archive.`,
              link: `/papers/${paper._id}`,
            });
          }

          const students = await User.find({
            role: "student",
            program: { $in: ["BSIT", "BSIS"] },
            _id: { $ne: paper.uploadedBy },
          }).select("_id");

          if (students.length > 0) {
            await Notification.insertMany(
              students.map((s) => ({
                recipient: s._id,
                type: "new_paper",
                title: "New Research Paper Available",
                message: `"${paper.title}" has been added to the CICS archive.`,
                link: `/papers/${paper._id}`,
              }))
            );
          }
        } catch (notifErr) {
          console.error("Approve notification error:", notifErr.message);
        }

        await recordAudit({
          req,
          action: "PAPER_APPROVED",
          category: "paper",
          severity: "info",
          targetType: "Paper",
          targetId: paper._id,
          targetLabel: paper.title,
          details: paper.reviewRemarks
            ? `Approved and published (${paper.course}). Remarks: ${paper.reviewRemarks}`
            : `Approved and published (${paper.course}).`,
        });

        return res.json({
          message: "Paper approved and published to the CICS archive.",
          paper,
        });
      }

      // Decline flow
      if (!String(remarks).trim()) {
        return res.status(400).json({
          message: "Please provide remarks explaining why the paper was declined.",
        });
      }

      paper.status = "declined";
      paper.reviewedBy = req.user.id;
      paper.reviewedAt = new Date();
      paper.reviewRemarks = String(remarks).trim();
      await paper.save();

      try {
        if (paper.uploadedBy) {
          await Notification.create({
            recipient: paper.uploadedBy,
            type: "paper_declined",
            paper: paper._id,
            title: "Research Submission Declined",
            message: `Your submission "${paper.title}" was declined: ${paper.reviewRemarks}`,
            link: "/my-submissions",
          });
        }
      } catch (notifErr) {
        console.error("Decline notification error:", notifErr.message);
      }

      await recordAudit({
        req,
        action: "PAPER_DECLINED",
        category: "paper",
        severity: "warning",
        targetType: "Paper",
        targetId: paper._id,
        targetLabel: paper.title,
        details: `Declined submission (${paper.course}). Remarks: ${paper.reviewRemarks}`,
      });

      return res.json({
        message: "Paper declined with reviewer remarks.",
        paper,
      });
    } catch (error) {
      return res.status(500).json({
        message: "Unable to review submission.",
        error: error.message,
      });
    }
  }
);

/* =========================================
   ADD NEW PAPER (DIRECT ADMIN PUBLISH)
   POST /api/papers
========================================= */

router.post("/", protect, adminOnly, uploadPaperFields, async (req, res) => {
  try {
    const {
      title,
      author,
      year,
      course,
      semester,
      adviser,
      abstract,
      keywords,
      submissionType,
    } = req.body;

    const paperFile = req.files?.file?.[0];
    const approvalSheetFile = req.files?.approvalSheet?.[0];

    if (!paperFile) {
      cleanupFiles(req.files);
      return res.status(400).json({
        message: "A PDF file is required.",
      });
    }

    const normalizedCourse = normalizeProgram(course);
    if (!isCicsProgram(normalizedCourse)) {
      cleanupFiles(req.files);
      return res.status(400).json({
        message: "Select a valid CICS program: BSIT or BSIS.",
      });
    }

    const approvedPapers = await Paper.find({
      status: "approved",
      course: { $in: ["BSIT", "BSIS"] },
    }).select("title author year course abstract keywords");

    const duplicateCheck = detectDuplicatePaper(
      title,
      abstract,
      approvedPapers
    );

    if (duplicateCheck.isDuplicate) {
      cleanupFiles(req.files);
      return res.status(409).json({
        message: `Cannot publish: ${duplicateCheck.reason}`,
        conflictPaper: duplicateCheck.conflictPaper,
      });
    }

    const paperId = new mongoose.Types.ObjectId();

    const newPaper = await Paper.create({
      _id: paperId,
      title,
      author,
      year,
      college: "CICS",
      course: normalizedCourse,
      semester: String(semester || "1st Semester").trim(),
      adviser,
      abstract,
      keywords: keywords
        ? String(keywords)
            .split(",")
            .map((keyword) => keyword.trim())
            .filter(Boolean)
        : [],
      filePath: `/api/papers/${paperId}/file`,
      approvalSheetPath: approvalSheetFile
        ? `/api/papers/${paperId}/approval-sheet`
        : "",
      fileData: {
        data: paperFile.buffer,
        contentType: paperFile.mimetype || "application/pdf",
        fileName: paperFile.originalname || "research-paper.pdf",
      },
      ...(approvalSheetFile
        ? {
            approvalSheetData: {
              data: approvalSheetFile.buffer,
              contentType: approvalSheetFile.mimetype || "application/pdf",
              fileName: approvalSheetFile.originalname || "approval-sheet.pdf",
            },
          }
        : {}),
      submissionType: submissionType === "proposal" ? "proposal" : "final",
      uploadedBy: req.user.id,
      reviewedBy: req.user.id,
      reviewedAt: new Date(),
      status: "approved",
    });

    try {
      const students = await User.find({
        role: "student",
        program: { $in: ["BSIT", "BSIS"] },
      }).select("_id");

      if (students.length > 0) {
        await Notification.insertMany(
          students.map((student) => ({
            recipient: student._id,
            type: "new_paper",
            title: "New Research Paper Available",
            message: `"${newPaper.title}" has been added to the research archive.`,
            link: `/papers/${newPaper._id}`,
          }))
        );
      }
    } catch (notificationError) {
      console.error("Paper notification error:", notificationError.message);
    }

    await recordAudit({
      req,
      action: "PAPER_PUBLISHED",
      category: "paper",
      severity: "info",
      targetType: "Paper",
      targetId: newPaper._id,
      targetLabel: newPaper.title,
      details: `Directly published by admin for ${normalizedCourse} (${year}).`,
    });

    return res.status(201).json({
      message: "Paper added to the archive.",
      paper: stripBinaryFields(newPaper),
    });
  } catch (error) {
    console.error("Paper upload error:", error.message);
    cleanupFiles(req.files);
    return res.status(500).json({
      message: "Upload failed.",
      error: error.message,
    });
  }
});

/* =========================================
   GET ALL APPROVED CICS PAPERS
   GET /api/papers
========================================= */

router.get("/", protect, async (req, res) => {
  try {
    const { search, year, course, semester, sort } = req.query;

    const filter = {
      status: "approved",
      course: { $in: ["BSIT", "BSIS"] },
    };

    if (search && search.trim()) {
      const escapedSearch = search
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { title: { $regex: escapedSearch, $options: "i" } },
        { author: { $regex: escapedSearch, $options: "i" } },
        { keywords: { $regex: escapedSearch, $options: "i" } },
      ];
    }

    if (year) {
      const selectedYear = Number(year);
      if (!Number.isInteger(selectedYear)) {
        return res.status(400).json({
          message: "Please provide a valid publication year.",
        });
      }
      filter.year = selectedYear;
    }

    if (course && course.trim()) {
      const normalizedCourse = normalizeProgram(course);
      if (!isCicsProgram(normalizedCourse)) {
        return res.status(400).json({
          message: "Choose BSIT or BSIS when filtering the CICS archive.",
        });
      }
      filter.course = normalizedCourse;
    }

    if (semester && semester.trim()) {
      filter.semester = semester.trim();
    }

    const sortOptions = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      "title-asc": { title: 1 },
      "title-desc": { title: -1 },
    };

    const sortOrder = sortOptions[sort] || sortOptions.newest;

    const [papers, user] = await Promise.all([
      Paper.find(filter)
        .collation({ locale: "en", strength: 2 })
        .sort(sortOrder),
      User.findById(req.user.id).select("bookmarks searchHistory"),
    ]);

    if (user && search && search.trim()) {
      const term = search.trim();
      const history = (user.searchHistory || []).filter(
        (item) => item.toLowerCase() !== term.toLowerCase()
      );
      history.unshift(term);

      await User.updateOne(
        { _id: user._id },
        { $set: { searchHistory: history.slice(0, 8) } }
      );
    }

    const bookmarkIdSet = new Set(
      (user?.bookmarks || []).map((id) => id.toString())
    );

    return res.json(
      papers.map((paper) => attachBookmarkFlag(paper, bookmarkIdSet))
    );
  } catch (error) {
    console.error("Paper search error:", error.message);
    return res.status(500).json({
      message: "Server error.",
      error: error.message,
    });
  }
});

/* =========================================
   GET PAPER CATEGORIES
========================================= */

router.get("/categories/list", protect, async (req, res) => {
  try {
    const categories = await Paper.aggregate([
      {
        $match: {
          status: "approved",
          course: { $in: ["BSIT", "BSIS"] },
        },
      },
      { $group: { _id: "$course", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    return res.json(
      categories.map((category) => ({
        course: category._id,
        count: category.count,
      }))
    );
  } catch (error) {
    return res.status(500).json({
      message: "Server error.",
      error: error.message,
    });
  }
});

/* =========================================
   GET RECENTLY VIEWED PAPERS
========================================= */

router.get("/recently-viewed", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate({
      path: "recentlyViewed.paper",
      match: {
        status: "approved",
        course: { $in: ["BSIT", "BSIS"] },
      },
    });

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const recentPapers = (user.recentlyViewed || [])
      .filter((item) => item.paper)
      .sort((a, b) => new Date(b.viewedAt) - new Date(a.viewedAt))
      .map((item) => ({
        ...item.paper.toObject(),
        viewedAt: item.viewedAt,
      }));

    return res.json(recentPapers);
  } catch (error) {
    return res.status(500).json({
      message: "Unable to load recently viewed papers.",
      error: error.message,
    });
  }
});

/* =========================================
   GET ALL PAPERS FOR ADMIN
========================================= */

router.get("/admin/all", protect, adminOnly, async (req, res) => {
  try {
    const papers = await Paper.find()
      .populate("uploadedBy", "name email studentId role")
      .populate("reviewedBy", "name role academicRank")
      .sort({ createdAt: -1 });
    return res.json(papers);
  } catch (error) {
    return res.status(500).json({
      message: "Server error.",
      error: error.message,
    });
  }
});

/* =========================================
   SERVE RESEARCH PDF / APPROVAL SHEET FROM MONGODB (OR DISK FALLBACK)
   GET /api/papers/:id/file
   GET /api/papers/:id/approval-sheet
========================================= */

router.get("/:id/file", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).end();
    }

    const paper = await Paper.findById(req.params.id).select(
      "+fileData.data +fileData.contentType +fileData.fileName filePath title"
    );
    if (!paper) {
      return res.status(404).end();
    }

    if (paper.fileData?.data && paper.fileData.data.length > 0) {
      const fileName = toSafeDownloadName(
        paper.fileData.fileName,
        `${paper.title || "research-paper"}.pdf`
      );
      res.setHeader(
        "Content-Type",
        paper.fileData.contentType || "application/pdf"
      );
      res.setHeader("Content-Disposition", `inline; filename="${fileName}"`);
      res.setHeader("Cache-Control", "public, max-age=86400");
      return res.send(paper.fileData.data);
    }

    if (paper.filePath && paper.filePath.startsWith("/uploads/")) {
      const diskPath = path.join(
        __dirname,
        "..",
        paper.filePath.replace(/^\//, "")
      );
      if (fs.existsSync(diskPath)) {
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", "inline");
        res.setHeader("Cache-Control", "public, max-age=86400");
        return res.sendFile(diskPath);
      }
    }

    return res.status(404).json({ message: "PDF file not found." });
  } catch (error) {
    return res.status(500).end();
  }
});

router.get("/:id/approval-sheet", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).end();
    }

    const paper = await Paper.findById(req.params.id).select(
      "+approvalSheetData.data +approvalSheetData.contentType +approvalSheetData.fileName approvalSheetPath"
    );
    if (!paper) {
      return res.status(404).end();
    }

    if (
      paper.approvalSheetData?.data &&
      paper.approvalSheetData.data.length > 0
    ) {
      const fileName = toSafeDownloadName(
        paper.approvalSheetData.fileName,
        "approval-sheet.pdf"
      );
      res.setHeader(
        "Content-Type",
        paper.approvalSheetData.contentType || "application/pdf"
      );
      res.setHeader("Content-Disposition", `inline; filename="${fileName}"`);
      res.setHeader("Cache-Control", "public, max-age=86400");
      return res.send(paper.approvalSheetData.data);
    }

    if (
      paper.approvalSheetPath &&
      paper.approvalSheetPath.startsWith("/uploads/")
    ) {
      const diskPath = path.join(
        __dirname,
        "..",
        paper.approvalSheetPath.replace(/^\//, "")
      );
      if (fs.existsSync(diskPath)) {
        res.setHeader("Content-Disposition", "inline");
        res.setHeader("Cache-Control", "public, max-age=86400");
        return res.sendFile(diskPath);
      }
    }

    return res.status(404).json({ message: "Approval sheet not found." });
  } catch (error) {
    return res.status(500).end();
  }
});

/* =========================================
   GET SINGLE PAPER DETAILS + AI RELATED STUDIES
========================================= */

router.get("/:id", protect, async (req, res) => {
  try {
    const paper = await Paper.findById(req.params.id)
      .populate("uploadedBy", "name email studentId role")
      .populate("reviewedBy", "name role academicRank");

    if (!paper) {
      return res.status(404).json({ message: "Paper not found." });
    }

    const isOwner =
      paper.uploadedBy &&
      (paper.uploadedBy._id || paper.uploadedBy).toString() === req.user.id;
    const isStaff = req.user.role === "admin" || req.user.role === "faculty";

    if (paper.status !== "approved" && !isOwner && !isStaff) {
      return res.status(404).json({ message: "Paper not found." });
    }

    const user = await User.findById(req.user.id).select(
      "bookmarks recentlyViewed program role"
    );

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    if (user.role === "student" && paper.status === "approved") {
      user.recentlyViewed = (user.recentlyViewed || []).filter(
        (item) => item.paper && !item.paper.equals(paper._id)
      );
      user.recentlyViewed.unshift({
        paper: paper._id,
        viewedAt: new Date(),
      });
      user.recentlyViewed = user.recentlyViewed.slice(0, 10);
      await user.save();
    }

    const approvedCandidates = await Paper.find({
      _id: { $ne: paper._id },
      status: "approved",
      course: { $in: ["BSIT", "BSIS"] },
    }).select("title author year course semester abstract keywords");

    const relatedPapers = findRelatedStudies(paper, approvedCandidates, 4);

    const bookmarkIdSet = new Set(
      (user.bookmarks || []).map((id) => id.toString())
    );

    const paperWithFlag = attachBookmarkFlag(paper, bookmarkIdSet);
    paperWithFlag.relatedPapers = relatedPapers;

    return res.json(paperWithFlag);
  } catch (error) {
    console.error("Paper detail error:", error.message);
    return res.status(500).json({
      message: "Server error.",
      error: error.message,
    });
  }
});

/* =========================================
   UPDATE PAPER (ADMIN OR AUTHOR RESUBMIT)
   PUT /api/papers/:id
========================================= */

router.put("/:id", protect, uploadPaperFields, async (req, res) => {
  try {
    const {
      title,
      author,
      year,
      course,
      semester,
      adviser,
      abstract,
      keywords,
      submissionType,
      status,
    } = req.body;

    const paper = await Paper.findById(req.params.id);
    if (!paper) {
      cleanupFiles(req.files);
      return res.status(404).json({ message: "Paper not found." });
    }

    const isOwner = paper.uploadedBy.toString() === req.user.id;
    const isAdmin = req.user.role === "admin";
    if (!isAdmin && !isOwner) {
      cleanupFiles(req.files);
      return res.status(403).json({ message: "Not authorized to edit this paper." });
    }

    const normalizedCourse = normalizeProgram(course || paper.course);
    if (!isCicsProgram(normalizedCourse)) {
      cleanupFiles(req.files);
      return res.status(400).json({
        message: "Select a valid CICS program: BSIT or BSIS.",
      });
    }

    const nextStatus = status
      ? String(status).trim().toLowerCase()
      : paper.status;

    if (isAdmin && nextStatus === "approved") {
      const approvedPapers = await Paper.find({
        status: "approved",
        course: { $in: ["BSIT", "BSIS"] },
      }).select("title author year course abstract keywords");

      const duplicateCheck = detectDuplicatePaper(
        title || paper.title,
        abstract || paper.abstract,
        approvedPapers,
        paper._id
      );

      if (duplicateCheck.isDuplicate) {
        cleanupFiles(req.files);
        return res.status(409).json({
          message: `Cannot approve: ${duplicateCheck.reason}`,
          conflictPaper: duplicateCheck.conflictPaper,
        });
      }
    }

    if (title !== undefined) paper.title = title;
    if (author !== undefined) paper.author = author;
    if (year !== undefined) paper.year = year;
    paper.course = normalizedCourse;
    if (semester !== undefined) paper.semester = String(semester).trim();
    if (adviser !== undefined) paper.adviser = adviser;
    if (abstract !== undefined) paper.abstract = abstract;
    if (submissionType !== undefined) {
      paper.submissionType =
        submissionType === "proposal" ? "proposal" : "final";
    }

    if (keywords !== undefined) {
      paper.keywords = keywords
        ? String(keywords)
            .split(",")
            .map((keyword) => keyword.trim())
            .filter(Boolean)
        : [];
    }

    if (isAdmin && status !== undefined) {
      if (!["pending", "approved", "declined", "archived"].includes(nextStatus)) {
        cleanupFiles(req.files);
        return res.status(400).json({ message: "Invalid paper status." });
      }
      paper.status = nextStatus;
    } else if (!isAdmin) {
      // Student resubmission returns to pending review
      paper.status = "pending";
      paper.reviewRemarks = "";
    }

    const paperFile = req.files?.file?.[0];
    const approvalSheetFile = req.files?.approvalSheet?.[0];

    if (paperFile) {
      unlinkPublicUpload(paper.filePath);
      paper.filePath = `/api/papers/${paper._id}/file`;
      paper.fileData = {
        data: paperFile.buffer,
        contentType: paperFile.mimetype || "application/pdf",
        fileName: paperFile.originalname || "research-paper.pdf",
      };
    }

    if (approvalSheetFile) {
      unlinkPublicUpload(paper.approvalSheetPath);
      paper.approvalSheetPath = `/api/papers/${paper._id}/approval-sheet`;
      paper.approvalSheetData = {
        data: approvalSheetFile.buffer,
        contentType: approvalSheetFile.mimetype || "application/pdf",
        fileName: approvalSheetFile.originalname || "approval-sheet.pdf",
      };
    }

    await paper.save();

    await recordAudit({
      req,
      action:
        paper.status === "archived"
          ? "PAPER_ARCHIVED"
          : paperFile || approvalSheetFile
          ? "PAPER_FILES_UPDATED"
          : "PAPER_UPDATED",
      category: "paper",
      severity: paper.status === "archived" || paperFile ? "warning" : "info",
      targetType: "Paper",
      targetId: paper._id,
      targetLabel: paper.title,
      details: `Updated record (status: ${paper.status}, course: ${paper.course}${
        paperFile ? ", replaced PDF" : ""
      }${approvalSheetFile ? ", replaced approval sheet" : ""}).`,
    });

    return res.json({
      message: "Paper updated.",
      paper: stripBinaryFields(paper),
    });
  } catch (error) {
    console.error("Paper update error:", error.message);
    cleanupFiles(req.files);
    return res.status(500).json({
      message: "Update failed.",
      error: error.message,
    });
  }
});

/* =========================================
   DELETE PAPER (ADMIN ONLY)
========================================= */

router.delete("/:id", protect, adminOnly, async (req, res) => {
  try {
    const paper = await Paper.findByIdAndDelete(req.params.id);
    if (!paper) {
      return res.status(404).json({ message: "Paper not found." });
    }

    unlinkPublicUpload(paper.filePath);
    unlinkPublicUpload(paper.approvalSheetPath);

    await User.updateMany(
      {},
      {
        $pull: {
          bookmarks: paper._id,
          recentlyViewed: { paper: paper._id },
        },
      }
    );

    await User.updateMany(
      { bookmarkCollections: { $exists: true, $type: "array" } },
      { $pull: { "bookmarkCollections.$[].papers": paper._id } }
    );

    await recordAudit({
      req,
      action: "PAPER_DELETED",
      category: "paper",
      severity: "critical",
      targetType: "Paper",
      targetId: paper._id,
      targetLabel: paper.title,
      details: `Permanently deleted ${paper.course} (${paper.year}) research paper by ${paper.author}.`,
    });

    return res.json({ message: "Paper deleted successfully." });
  } catch (error) {
    return res.status(500).json({
      message: "Unable to delete paper.",
      error: error.message,
    });
  }
});

/* =========================================
   UPDATE PAPER STATUS (APPROVED / ARCHIVED)
========================================= */

router.patch("/:id/status", protect, adminOnly, async (req, res) => {
  try {
    const nextStatus = String(req.body.status || "")
      .trim()
      .toLowerCase();

    if (!["approved", "archived", "declined", "pending"].includes(nextStatus)) {
      return res.status(400).json({
        message: "Invalid status.",
      });
    }

    const paper = await Paper.findById(req.params.id);
    if (!paper) {
      return res.status(404).json({ message: "Paper not found." });
    }

    if (nextStatus === "approved") {
      const approvedPapers = await Paper.find({
        status: "approved",
        course: { $in: ["BSIT", "BSIS"] },
      }).select("title author year course abstract keywords");

      const duplicateCheck = detectDuplicatePaper(
        paper.title,
        paper.abstract,
        approvedPapers,
        paper._id
      );

      if (duplicateCheck.isDuplicate) {
        return res.status(409).json({
          message: `Cannot approve: ${duplicateCheck.reason}`,
          conflictPaper: duplicateCheck.conflictPaper,
        });
      }
    }

    paper.status = nextStatus;
    await paper.save();

    return res.json({
      message:
        nextStatus === "archived"
          ? "Paper archived."
          : "Paper status updated.",
      paper,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Unable to update paper status.",
      error: error.message,
    });
  }
});

module.exports = router;
