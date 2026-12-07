
const express = require("express");

const Content = require("../models/Content");
const { protect, adminOnly } = require("../middleware/auth");
const { recordAudit } = require("../utils/auditLogger");

const router = express.Router();

/* =========================================
   DEFAULT CICS CONTENT
========================================= */

const DEFAULTS = {
  help: `Getting started

To create an account, click "Register here" on the login page. Enter your Student ID, full name, email, CICS program (BSIT or BSIS), and a password of at least 8 characters.

Finding research papers

Go to Research Papers and search by title, author, or keyword. You can also browse by Categories to see papers grouped by program.

Reading and saving papers

Click a paper to view its abstract, preview the PDF, and download it. Click the star icon to bookmark a paper for later. You can find saved papers under My Bookmarks.

Your account

Open My Profile to update your name and photo. Use the Dark Mode switch in the sidebar to change the app's appearance.

Forgot your password?

On the login page, click "Forgot password?" and follow the instructions. A reset code will be sent to your email.`,

  about: `Digital Archiving and Retrieval System (DARS)

College of Information and Computing Sciences (CICS)

DARS is a web-based research archive for the College of Information and Computing Sciences (CICS), covering BSIT and BSIS research papers.

It provides an organized and searchable place where students can find earlier research studies for reference, while administrators can manage and maintain the digital archive.

What you can do

Search and discover research papers by title, author, keyword, year, or program.

Preview PDF files, download research papers, and copy ready-made APA or MLA citations.

Bookmark papers you want to read again.

Administrators can add, edit, and organize research papers and view archive analytics.

Programs covered

BSIT — Bachelor of Science in Information Technology

BSIS — Bachelor of Science in Information Systems

System information

Version 1.0

Built with React, Node.js, Express, and MongoDB.`,
};

/* =========================================
   GET CONTENT
   GET /api/content/:key
========================================= */

router.get("/:key", protect, async (req, res) => {
  try {
    const { key } = req.params;

    if (!["help", "about"].includes(key)) {
      return res.status(404).json({
        message: "Content page not found.",
      });
    }

    let content = await Content.findOne({
      key,
    });

    if (!content) {
      const defaultBody = DEFAULTS[key] || "";

      content = await Content.create({
        key,
        body: defaultBody,
      });
    }

    return res.json(content);
  } catch (error) {
    return res.status(500).json({
      message: "Server error.",
      error: error.message,
    });
  }
});

/* =========================================
   UPDATE CONTENT
   ADMIN ONLY
   PUT /api/content/:key
========================================= */

router.put(
  "/:key",
  protect,
  adminOnly,
  async (req, res) => {
    try {
      const { key } = req.params;
      const { body } = req.body;

      if (!["help", "about"].includes(key)) {
        return res.status(404).json({
          message: "Content page not found.",
        });
      }

      if (body === undefined) {
        return res.status(400).json({
          message: "Body text is required.",
        });
      }

      const content = await Content.findOneAndUpdate(
        {
          key,
        },
        {
          body,
        },
        {
          new: true,
          upsert: true,
          runValidators: true,
        }
      );

      await recordAudit({
        req,
        action: "CONTENT_UPDATED",
        category: "settings",
        severity: "info",
        targetType: "Content",
        targetId: content._id,
        targetLabel: key === "help" ? "Help Guide" : "About DARS",
        details: `Updated public/system content section "${key}".`,
      });

      return res.json({
        message: "Content saved successfully.",
        content,
      });
    } catch (error) {
      return res.status(500).json({
        message: "Server error.",
        error: error.message,
      });
    }
  }
);

module.exports = router;