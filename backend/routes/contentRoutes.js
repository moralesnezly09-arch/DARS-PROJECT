
const express = require("express");

const Content = require("../models/Content");
const { protect, adminOnly } = require("../middleware/auth");
const { recordAudit } = require("../utils/auditLogger");

const router = express.Router();

/* =========================================
   DEFAULT CICS CONTENT
========================================= */

const DEFAULTS = {
  help: `Getting Started & Registration

To create a student account, select "Register here" on the Login screen and enter your Student ID, full name, email address, CICS program (BSIT or BSIS), year level, and an 8-character password. Verify your email using the OTP code sent to you before signing in. Faculty accounts are provisioned by the CICS Administrator.

Searching & Browsing Research Papers

Use the Home search bar or open Research Papers to search approved studies by title, author, or keyword. You can filter results by program (BSIT or BSIS), publication year, semester, or sort order, or browse Categories for program overviews.

Reading PDFs, Citations & Bookmarks

Open any research paper to read its abstract, preview or download the full PDF manuscript, and copy formatted APA or MLA citations. Tap the bookmark icon to save studies to Bookmarks, and revisit your past views anytime under Activity History.

Submitting a Research Paper

Go to Submit Paper to upload either a Proposal or Final Defended research study. Fill in your study details, keywords, academic year, and semester, attach your PDF manuscript (and approval sheet photo if required), and run the built-in similarity check before submitting. Track approval status under My Submissions.

Faculty Review & Colloquium

Authorized CICS faculty reviewers evaluate incoming submissions in the Review Queue. All students, faculty, and administrators can open Colloquium to view CICS Research Congress schedules, venues, presentation time slots, RSVP attendance, live updates, and Session Q&A.

Messages, Notifications & Account

Use Messages to chat directly with the DARS Administrator for support. Check the bell icon for Notifications about paper reviews, messages, and colloquium updates. Open Profile & Settings to update your photo, profile details, or switch between Light and Dark mode. If you forget your password, click "Forgot password?" on the Login page for OTP recovery.`,

  about: `Digital Archiving and Retrieval System (DARS)

DARS is the official digital research repository of the College of Information and Computing Sciences (CICS) at Zamboanga Peninsula Polytechnic State University (ZPPSU), purpose-built for archiving, reviewing, and retrieving BSIT and BSIS capstone and thesis studies.

Core System Capabilities

• Centralized Digital Archive: Stores approved BSIT and BSIS manuscripts and approval sheets securely in cloud MongoDB storage for fast, anywhere PDF preview and download.
• Smart Search & Citations: Filter research records by title, author, keyword, program, year, or semester with one-click APA and MLA citation copying.
• Student Submission & Similarity Check: Built-in proposal and final study submission workflow with automatic title/abstract duplicate checking and status tracking.
• Faculty Review & CICS Colloquium: Dedicated faculty Review Queue plus Colloquium event schedules, panel assignments, RSVP attendance, and live Session Q&A.
• Role-Based Dashboards & Audit Trail: Tailored views for Students, Faculty Reviewers, and CICS Administrators, backed by archive analytics and an immutable security Audit Trail.
• Direct Support & Alerts: Built-in Student-to-Admin support messaging, real-time notifications, bookmarks, and activity history.

Programs Covered

• BSIT — Bachelor of Science in Information Technology.
• BSIS — Bachelor of Science in Information Systems.

System & Platform Architecture

• Cross-platform access via Web Application (React + Vite) and Android Mobile App (React Native / Expo).
• Powered by Node.js, Express REST API, and MongoDB Atlas.
• Release Version: DARS CICS v1.0 — ZPPSU College of Information and Computing Sciences.`,
};

router.DEFAULTS = DEFAULTS;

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