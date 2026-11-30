const express = require("express");
const Content = require("../models/Content");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

// Starting text the first time each page is opened, before any admin
// has edited it. After that, whatever is saved in the database wins.
const DEFAULTS = {
  help: `Getting started

To create an account, click "Register here" on the login page. Enter your Student ID, full name, email, and a password of at least 6 characters.

Finding research papers

Go to Research Papers and search by title, author, or keyword. You can also browse by Categories to see papers grouped by program.

Reading and saving papers

Click a paper to view its abstract, preview the PDF, and download it. Click the star icon to bookmark a paper for later — find it again under My Bookmarks.

Your account

Open My Profile to update your name and photo. Use the Dark Mode switch in the sidebar to change the app's appearance.

Forgot your password?

On the login page, click "Forgot password?" and follow the instructions. A reset code will be sent to your email.`,

  about: `Digital Archiving and Retrieval System (DARS)
Zamboanga Peninsula Polytechnic State University

DARS is a web-based archive of student research papers. It replaces scattered folders and printed binders with one organized, searchable place where students can look up earlier studies for reference, and where administrators can keep the collection up to date.

What you can do

Search and discover papers by title, author, keyword, year, or program. Preview PDFs, download them, and copy ready-made APA or MLA citations. Bookmark papers you want to revisit. Administrators can add, edit, and organize the archive, and view analytics on what's being read.

System information

Version 1.0
Built with React, Node.js, Express, and MongoDB.`,
};

// GET /api/content/:key
router.get("/:key", protect, async (req, res) => {
  try {
    const { key } = req.params;
    let content = await Content.findOne({ key });

    if (!content) {
      const defaultBody = DEFAULTS[key] || "";
      content = await Content.create({ key, body: defaultBody });
    }

    res.json(content);
  } catch (error) {
    res.status(500).json({ message: "Server error.", error: error.message });
  }
});

// PUT /api/content/:key  (ADMIN ONLY)
router.put("/:key", protect, adminOnly, async (req, res) => {
  try {
    const { key } = req.params;
    const { body } = req.body;

    if (body === undefined) {
      return res.status(400).json({ message: "Body text is required." });
    }

    const content = await Content.findOneAndUpdate(
      { key },
      { body },
      { new: true, upsert: true }
    );

    res.json({ message: "Saved.", content });
  } catch (error) {
    res.status(500).json({ message: "Server error.", error: error.message });
  }
});

module.exports = router;