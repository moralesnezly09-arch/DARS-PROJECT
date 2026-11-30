
const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const Paper = require("../models/Paper");
const User = require("../models/User");
const Notification = require("../models/Notification");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, "..", "uploads"));
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== "application/pdf") {
      return cb(new Error("Only PDF files are allowed."));
    }

    cb(null, true);
  },
});

const attachBookmarkFlag = (paperDoc, bookmarkIdSet) => {
  const paper = paperDoc.toObject();
  paper.isBookmarked = bookmarkIdSet.has(paper._id.toString());
  return paper;
};

router.post("/", protect, adminOnly, upload.single("file"), async (req, res) => {
  try {
    const {
      title,
      author,
      year,
      course,
      adviser,
      abstract,
      keywords,
    } = req.body;

    if (!req.file) {
      return res.status(400).json({
        message: "A PDF file is required.",
      });
    }

    const newPaper = await Paper.create({
      title,
      author,
      year,
      course,
      adviser,
      abstract,
      keywords: keywords
        ? keywords.split(",").map((k) => k.trim()).filter(Boolean)
        : [],
      filePath: `/uploads/${req.file.filename}`,
      uploadedBy: req.user.id,
      status: "approved",
    });

    try {
      const students = await User.find({
        role: "student",
      }).select("_id");

      if (students.length > 0) {
        await Notification.insertMany(
          students.map((student) => ({
            recipient: student._id,
            type: "new_paper",
            title: "New Research Paper Available",
            message: `"${newPaper.title}" has been added to the research archive.`,
            link: "/",
          }))
        );
      }
    } catch (notificationError) {
      console.error("Paper notification error:", notificationError.message);
    }

    res.status(201).json({
      message: "Paper added to the archive.",
      paper: newPaper,
    });
  } catch (error) {
    console.error("Paper upload error:", error.message);

    res.status(500).json({
      message: "Upload failed.",
      error: error.message,
    });
  }
});

router.get("/", protect, async (req, res) => {
  try {
    const { search, year, course, sort } = req.query;

    const filter = {
      status: "approved",
    };

    if (search && search.trim()) {
      const searchTerm = search.trim();

      filter.$or = [
        { title: { $regex: searchTerm, $options: "i" } },
        { author: { $regex: searchTerm, $options: "i" } },
        { keywords: { $regex: searchTerm, $options: "i" } },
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
      filter.course = course.trim();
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
        {
          $set: {
            searchHistory: history.slice(0, 8),
          },
        }
      );
    }

    const bookmarkIdSet = new Set(
      (user?.bookmarks || []).map((id) => id.toString())
    );

    res.json(
      papers.map((paper) =>
        attachBookmarkFlag(paper, bookmarkIdSet)
      )
    );
  } catch (error) {
    console.error("Paper search error:", error.message);

    res.status(500).json({
      message: "Server error.",
      error: error.message,
    });
  }
});

router.get("/categories/list", protect, async (req, res) => {
  try {
    const categories = await Paper.aggregate([
      {
        $match: {
          status: "approved",
          course: { $nin: [null, ""] },
        },
      },
      {
        $group: {
          _id: "$course",
          count: { $sum: 1 },
        },
      },
      {
        $sort: { count: -1 },
      },
    ]);

    res.json(
      categories.map((category) => ({
        course: category._id,
        count: category.count,
      }))
    );
  } catch (error) {
    console.error("Paper categories error:", error.message);

    res.status(500).json({
      message: "Server error.",
      error: error.message,
    });
  }
});

router.get("/recently-viewed", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate({
      path: "recentlyViewed.paper",
      match: { status: "approved" },
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    const recentPapers = (user.recentlyViewed || [])
      .filter((item) => item.paper)
      .sort(
        (a, b) =>
          new Date(b.viewedAt) - new Date(a.viewedAt)
      )
      .map((item) => ({
        ...item.paper.toObject(),
        viewedAt: item.viewedAt,
      }));

    res.json(recentPapers);
  } catch (error) {
    console.error("Recently viewed error:", error.message);

    res.status(500).json({
      message: "Unable to load recently viewed papers.",
      error: error.message,
    });
  }
});

router.get("/:id", protect, async (req, res) => {
  try {
    const paper = await Paper.findOne({
      _id: req.params.id,
      status: "approved",
    });

    if (!paper) {
      return res.status(404).json({
        message: "Paper not found.",
      });
    }

    const user = await User.findById(req.user.id).select(
      "bookmarks recentlyViewed program role"
    );

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    if (user.role === "student") {
      user.recentlyViewed = (user.recentlyViewed || []).filter(
        (item) =>
          item.paper &&
          !item.paper.equals(paper._id)
      );

      user.recentlyViewed.unshift({
        paper: paper._id,
        viewedAt: new Date(),
      });

      user.recentlyViewed = user.recentlyViewed.slice(0, 10);

      await user.save();
    }

    const keywords = Array.isArray(paper.keywords)
      ? paper.keywords.filter(Boolean)
      : [];

    const conditions = [];

    if (paper.course) {
      conditions.push({
        course: paper.course,
      });
    }

    if (keywords.length > 0) {
      conditions.push({
        keywords: { $in: keywords },
      });
    }

    let relatedPapers = [];

    if (conditions.length > 0) {
      const candidates = await Paper.find({
        _id: { $ne: paper._id },
        status: "approved",
        $or: conditions,
      }).select("title author year course keywords");

      relatedPapers = candidates
        .map((candidate) => {
          const candidateKeywords = Array.isArray(candidate.keywords)
            ? candidate.keywords
            : [];

          const matchingKeywords = candidateKeywords.filter(
            (keyword) =>
              keywords.some(
                (currentKeyword) =>
                  String(currentKeyword).toLowerCase() ===
                  String(keyword).toLowerCase()
              )
          ).length;

          const sameCourse =
            paper.course &&
            candidate.course &&
            paper.course.toLowerCase() ===
              candidate.course.toLowerCase();

          const score =
            (sameCourse ? 3 : 0) +
            matchingKeywords * 2;

          return {
            paper: candidate,
            score,
          };
        })
        .filter((item) => item.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 4)
        .map((item) => item.paper);
    }

    const bookmarkIdSet = new Set(
      (user.bookmarks || []).map((id) => id.toString())
    );

    const paperWithFlag = attachBookmarkFlag(
      paper,
      bookmarkIdSet
    );

    paperWithFlag.relatedPapers = relatedPapers;

    res.json(paperWithFlag);
  } catch (error) {
    console.error("Paper detail error:", error.message);

    res.status(500).json({
      message: "Server error.",
      error: error.message,
    });
  }
});

router.put(
  "/:id",
  protect,
  adminOnly,
  upload.single("file"),
  async (req, res) => {
    try {
      const {
        title,
        author,
        year,
        course,
        adviser,
        abstract,
        keywords,
      } = req.body;

      const paper = await Paper.findById(req.params.id);

      if (!paper) {
        return res.status(404).json({
          message: "Paper not found.",
        });
      }

      paper.title = title;
      paper.author = author;
      paper.year = year;
      paper.course = course;
      paper.adviser = adviser;
      paper.abstract = abstract;
      paper.keywords = keywords
        ? keywords.split(",").map((k) => k.trim()).filter(Boolean)
        : [];

      if (req.file) {
        const oldFilePath = path.join(
          __dirname,
          "..",
          paper.filePath
        );

        fs.unlink(oldFilePath, (err) => {
          if (err) {
            console.log("Old file cleanup skipped:", err.message);
          }
        });

        paper.filePath = `/uploads/${req.file.filename}`;
      }

      await paper.save();

      res.json({
        message: "Paper updated.",
        paper,
      });
    } catch (error) {
      console.error("Paper update error:", error.message);

      res.status(500).json({
        message: "Update failed.",
        error: error.message,
      });
    }
  }
);

router.get("/admin/all", protect, adminOnly, async (req, res) => {
  try {
    const papers = await Paper.find().sort({ createdAt: -1 });
    res.json(papers);
  } catch (error) {
    console.error("Admin paper list error:", error.message);

    res.status(500).json({
      message: "Server error.",
      error: error.message,
    });
  }
});

router.delete("/:id", protect, adminOnly, async (req, res) => {
  try {
    const paper = await Paper.findByIdAndDelete(req.params.id);

    if (!paper) {
      return res.status(404).json({
        message: "Paper not found.",
      });
    }

    if (paper.filePath) {
      const filePath = path.join(
        __dirname,
        "..",
        paper.filePath
      );

      fs.unlink(filePath, (err) => {
        if (err) {
          console.log("File cleanup skipped:", err.message);
        }
      });
    }

    await User.updateMany(
      {},
      {
        $pull: {
          bookmarks: paper._id,
          "bookmarkCollections.$[].papers": paper._id,
          recentlyViewed: {
            paper: paper._id,
          },
        },
      }
    );

    res.json({
      message: "Paper deleted.",
    });
  } catch (error) {
    console.error("Paper deletion error:", error.message);

    res.status(500).json({
      message: "Server error.",
      error: error.message,
    });
  }
});

module.exports = router;