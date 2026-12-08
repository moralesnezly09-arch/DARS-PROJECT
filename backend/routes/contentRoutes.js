
const express = require("express");

const Content = require("../models/Content");
const { protect, adminOnly } = require("../middleware/auth");
const { recordAudit } = require("../utils/auditLogger");

const router = express.Router();

/* =========================================
   DEFAULT CICS CONTENT
========================================= */

const DEFAULTS = {
  help: `Navigating Your Dashboard

Use your Home dashboard to jump straight to approved BSIT & BSIS studies, Recent Searches, Bookmarks, Submissions, Colloquium schedules, or Admin/Faculty tools based on your role.

Searching & Browsing Research Papers

Open Research Papers or use the Home search bar to look up studies by title, author, or keyword. Narrow results by program (BSIT or BSIS), publication year, semester, or sort order, or browse Categories for program-grouped studies.

Reading PDFs, Citations & Bookmarks

Select any paper to read its abstract, preview or download the full PDF manuscript, and copy formatted APA or MLA citations. Tap Bookmark to save papers for later, and review previously opened studies under Activity History.

Submitting a Research Paper

Open Submit Paper to upload either a Proposal or Final Defended research study. Enter your title, authors, abstract, keywords, program, year, and semester, attach your PDF manuscript (and approval sheet photo when required), and check the built-in similarity report before submitting. Track approval status anytime in My Submissions.

Faculty Review Queue & CICS Colloquium

Authorized CICS faculty reviewers inspect incoming submissions in the Review Queue. All users can open Colloquium to view CICS Research Congress events, venues, presentation schedules, RSVP attendance, live announcements, and Session Q&A.

Messages, Notifications & Profile Settings

Use Messages to chat directly with the DARS Administrator for assistance. Check the bell icon for Notifications about paper reviews, messages, and colloquium alerts. Open Profile & Settings to update your name, avatar, or password, or toggle between Light and Dark mode.`,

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