const fs = require("fs/promises");
const path = require("path");
const Paper = require("../models/Paper");
const User = require("../models/User");
const Notification = require("../models/Notification");

function parseKeywords(value) {
  if (Array.isArray(value)) {
    return value
      .map((keyword) => String(keyword).trim())
      .filter(Boolean);
  }

  if (typeof value !== "string") {
    return [];
  }

  return value
    .split(",")
    .map((keyword) => keyword.trim())
    .filter(Boolean);
}

function paperFields(body) {
  return {
    title: body.title,
    author: body.author,
    year: Number(body.year),
    course: body.course,
    adviser: body.adviser || "",
    abstract: body.abstract,
    keywords: parseKeywords(body.keywords),
  };
}

function normalizeText(value) {
  return String(value || "").trim().toLowerCase();
}

async function notifyStudentsAboutRelatedResearch(newPaper) {
  try {
    const students = await User.find({
      role: "student",
      bookmarks: { $exists: true, $ne: [] },
    }).populate({
      path: "bookmarks",
      match: { status: "approved" },
      select: "title course keywords status",
    });

    const newKeywords = new Set(
      (newPaper.keywords || [])
        .map(normalizeText)
        .filter(Boolean)
    );

    const newCourse = normalizeText(newPaper.course);
    const notifications = [];

    for (const student of students) {
      const bookmarkedPapers = student.bookmarks || [];

      const hasRelatedPaper = bookmarkedPapers.some((bookmarkedPaper) => {
        if (!bookmarkedPaper) return false;

        const bookmarkedKeywords = (
          bookmarkedPaper.keywords || []
        )
          .map(normalizeText)
          .filter(Boolean);

        const hasMatchingKeyword = bookmarkedKeywords.some(
          (keyword) => newKeywords.has(keyword)
        );

        const hasSameCourse =
          newCourse &&
          normalizeText(bookmarkedPaper.course) === newCourse;

        return hasMatchingKeyword || hasSameCourse;
      });

      if (!hasRelatedPaper) continue;

      const alreadyNotified = await Notification.exists({
        recipient: student._id,
        type: "related_research",
        paper: newPaper._id,
      });

      if (alreadyNotified) continue;

      notifications.push({
        recipient: student._id,
        type: "related_research",
        paper: newPaper._id,
        title: "New related research available",
        message: `"${newPaper.title}" may be related to research you bookmarked.`,
        link: `/papers/${newPaper._id}`,
      });
    }

    if (notifications.length) {
      await Notification.insertMany(notifications, {
        ordered: false,
      });
    }
  } catch (error) {
    console.error(
      "Related research notification failed:",
      error.message
    );
  }
}

async function createPaper(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({
        message: "A PDF file is required.",
      });
    }

    const paper = await Paper.create({
      ...paperFields(req.body),
      filePath: `/uploads/${req.file.filename}`,
      uploadedBy: req.user.id,
    });

    if (paper.status === "approved") {
      await notifyStudentsAboutRelatedResearch(paper);
    }

    return res.status(201).json(paper);
  } catch (error) {
    console.error("Paper creation failed:", error.message);

    return res.status(400).json({
      message:
        "Unable to create paper. Check that all required fields are valid.",
    });
  }
}

async function getPapers(req, res) {
  try {
    const { search, year, course } = req.query;
    const filter = { status: "approved" };

    if (year) {
      const parsedYear = Number(year);

      if (!Number.isInteger(parsedYear)) {
        return res.status(400).json({
          message: "Year must be a valid number.",
        });
      }

      filter.year = parsedYear;
    }

    if (course) {
      filter.course = course;
    }

    if (typeof search === "string" && search.trim()) {
      const escapedSearch = search
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { title: { $regex: escapedSearch, $options: "i" } },
        { author: { $regex: escapedSearch, $options: "i" } },
        { keywords: { $regex: escapedSearch, $options: "i" } },
      ];

      await User.findByIdAndUpdate(req.user.id, {
        $pull: { searchHistory: search.trim() },
      });

      await User.findByIdAndUpdate(req.user.id, {
        $push: {
          searchHistory: {
            $each: [search.trim()],
            $position: 0,
            $slice: 10,
          },
        },
      });
    }

    const papers = await Paper.find(filter).sort({
      createdAt: -1,
    });

    const user = await User.findById(req.user.id).select("bookmarks");

    const bookmarks = new Set(
      (user?.bookmarks || []).map((id) => id.toString())
    );

    return res.json(
      papers.map((paper) => ({
        ...paper.toObject(),
        isBookmarked: bookmarks.has(paper._id.toString()),
      }))
    );
  } catch (error) {
    console.error("Paper search failed:", error.message);

    return res.status(500).json({
      message: "Unable to load papers.",
    });
  }
}

async function getPaper(req, res) {
  try {
    const paper = await Paper.findOneAndUpdate(
      {
        _id: req.params.id,
        status: "approved",
      },
      {
        $inc: { viewCount: 1 },
      },
      { new: true }
    );

    if (!paper) {
      return res.status(404).json({
        message: "Paper not found.",
      });
    }

    const user = await User.findById(req.user.id).select("bookmarks");

    return res.json({
      ...paper.toObject(),
      isBookmarked: Boolean(
        user?.bookmarks.some((id) => id.equals(paper._id))
      ),
    });
  } catch (error) {
    console.error("Paper lookup failed:", error.message);

    return res.status(400).json({
      message: "Unable to load paper.",
    });
  }
}

async function getCategories(req, res) {
  try {
    const categories = await Paper.aggregate([
      { $match: { status: "approved" } },
      {
        $group: {
          _id: "$course",
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return res.json(
      categories.map(({ _id, count }) => ({
        course: _id,
        count,
      }))
    );
  } catch (error) {
    console.error("Category lookup failed:", error.message);

    return res.status(500).json({
      message: "Unable to load categories.",
    });
  }
}

async function getAllPapers(req, res) {
  try {
    return res.json(
      await Paper.find().sort({ createdAt: -1 })
    );
  } catch (error) {
    console.error("Admin paper lookup failed:", error.message);

    return res.status(500).json({
      message: "Unable to load papers.",
    });
  }
}

async function updatePaper(req, res) {
  try {
    const updates = paperFields(req.body);

    if (req.file) {
      updates.filePath = `/uploads/${req.file.filename}`;
    }

    const paper = await Paper.findByIdAndUpdate(
      req.params.id,
      updates,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!paper) {
      return res.status(404).json({
        message: "Paper not found.",
      });
    }

    return res.json(paper);
  } catch (error) {
    console.error("Paper update failed:", error.message);

    return res.status(400).json({
      message:
        "Unable to update paper. Check that all fields are valid.",
    });
  }
}

async function deletePaper(req, res) {
  try {
    const paper = await Paper.findByIdAndDelete(req.params.id);

    if (!paper) {
      return res.status(404).json({
        message: "Paper not found.",
      });
    }

    if (paper.filePath && paper.filePath.startsWith("/uploads/")) {
      const filePath = path.join(
        __dirname,
        "..",
        paper.filePath.replace(/^\//, "")
      );

      try {
        await fs.unlink(filePath);
      } catch (error) {
        if (error.code !== "ENOENT") {
          console.error("Paper file cleanup failed:", error.message);
        }
      }
    }

    return res.json({
      message: "Paper deleted.",
    });
  } catch (error) {
    console.error("Paper deletion failed:", error.message);

    return res.status(400).json({
      message: "Unable to delete paper.",
    });
  }
}

module.exports = {
  createPaper,
  getPapers,
  getPaper,
  getCategories,
  updatePaper,
  getAllPapers,
  deletePaper,
};