const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const User = require("../models/User");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

// ----- File upload setup for profile pictures -----
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, "..", "uploads", "avatars"));
  },
  filename: (req, file, cb) => {
    cb(null, `${req.user.id}-${Date.now()}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error("Only JPG, PNG, or WEBP images are allowed."));
    }
    cb(null, true);
  },
});

// GET /api/users/profile
router.get("/profile", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: "Server error.", error: error.message });
  }
});

// PUT /api/users/profile
router.put("/profile", protect, upload.single("profilePicture"), async (req, res) => {
  try {
    const { name, year, program } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    if (name) user.name = name;
    if (year !== undefined) user.year = year;
    if (program !== undefined) user.program = program;

    if (req.file) {
      if (user.profilePicture) {
        const oldPath = path.join(__dirname, "..", user.profilePicture);
        fs.unlink(oldPath, (err) => {
          if (err) console.log("Old avatar cleanup skipped:", err.message);
        });
      }
      user.profilePicture = `/uploads/avatars/${req.file.filename}`;
    }

    await user.save();

    res.json({
      message: "Profile updated.",
      user: {
        id: user._id,
        name: user.name,
        role: user.role,
        year: user.year,
        program: user.program,
        profilePicture: user.profilePicture,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Update failed.", error: error.message });
  }
});

// GET /api/users/search-history
router.get("/search-history", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("searchHistory");
    res.json(user?.searchHistory || []);
  } catch (error) {
    res.status(500).json({ message: "Server error.", error: error.message });
  }
});

// DELETE /api/users/search-history
router.delete("/search-history", protect, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user.id, { searchHistory: [] });
    res.json({ message: "Search history cleared." });
  } catch (error) {
    res.status(500).json({ message: "Server error.", error: error.message });
  }
});

// GET /api/users/students  (ADMIN ONLY)
// Lists every registered student. Passwords and reset codes are never sent.
// The page filters/searches this list in the browser.
router.get("/students", protect, adminOnly, async (req, res) => {
  try {
    const students = await User.find({ role: "student" })
      .select("name email studentId year program profilePicture createdAt bookmarks")
      .sort({ createdAt: -1 });

    res.json(
      students.map((s) => ({
        _id: s._id,
        name: s.name,
        email: s.email,
        studentId: s.studentId,
        year: s.year,
        program: s.program,
        profilePicture: s.profilePicture,
        createdAt: s.createdAt,
        bookmarkCount: (s.bookmarks || []).length,
      }))
    );
  } catch (error) {
    res.status(500).json({ message: "Server error.", error: error.message });
  }
});

module.exports = router;