const express = require("express");
const mongoose = require("mongoose");
const Colloquium = require("../models/Colloquium");
const User = require("../models/User");
const Paper = require("../models/Paper");
const Notification = require("../models/Notification");
const {
  protect,
  adminOnly,
  facultyOrAdmin,
} = require("../middleware/auth");
const { recordAudit } = require("../utils/auditLogger");

const router = express.Router();

const populateColloquium = (query) =>
  query
    .populate("reviewers", "name email academicRank contactNumber")
    .populate("attendees.user", "name email role program academicRank profilePicture")
    .populate(
      "entries.paper",
      "title author year course semester status filePath approvalSheetPath uploadedBy"
    );

/* =========================================
   LIST COLLOQUIUM / RESEARCH CONGRESS EVENTS
   GET /api/colloquium
========================================= */

router.get("/", protect, async (req, res) => {
  try {
    const events = await populateColloquium(Colloquium.find()).sort({
      eventDate: -1,
    });

    return res.json(events);
  } catch (error) {
    return res.status(500).json({
      message: "Unable to load colloquium events.",
      error: error.message,
    });
  }
});

/* =========================================
   CREATE COLLOQUIUM / RESEARCH CONGRESS
   ADMIN ONLY - POST /api/colloquium
========================================= */

router.post("/", protect, adminOnly, async (req, res) => {
  try {
    const {
      title,
      theme,
      academicYear,
      semester,
      eventDate,
      eventTime,
      modality,
      venue,
      meetingLink,
      audience,
      guidelines,
      description,
      status,
      reviewers,
      entries,
    } = req.body;

    if (!title?.trim() || !eventDate) {
      return res.status(400).json({
        message: "Event title and date are required.",
      });
    }

    const reviewerIds = Array.isArray(reviewers)
      ? reviewers.filter((id) => mongoose.Types.ObjectId.isValid(id))
      : [];

    const validEntries = Array.isArray(entries)
      ? entries
          .filter((e) => e.paper && mongoose.Types.ObjectId.isValid(e.paper))
          .map((e) => ({
            paper: e.paper,
            presenterName: String(e.presenterName || "").trim(),
            scheduleSlot: String(e.scheduleSlot || "").trim(),
          }))
      : [];

    const event = await Colloquium.create({
      title: title.trim(),
      theme: String(theme || "").trim(),
      college: "CICS",
      academicYear: String(academicYear || "").trim(),
      semester: String(semester || "1st Semester").trim(),
      eventDate: new Date(eventDate),
      eventTime: String(eventTime || "").trim(),
      modality: ["onsite", "online", "hybrid"].includes(modality)
        ? modality
        : "onsite",
      venue: String(venue || "").trim(),
      meetingLink: String(meetingLink || "").trim(),
      audience:
        String(audience || "").trim() ||
        "CICS Faculty & Students (BSIT / BSIS)",
      guidelines: String(guidelines || "").trim(),
      description: String(description || "").trim(),
      status: ["upcoming", "ongoing", "completed"].includes(status)
        ? status
        : "upcoming",
      reviewers: reviewerIds,
      entries: validEntries,
      createdBy: req.user.id,
    });

    if (reviewerIds.length > 0) {
      try {
        await Notification.insertMany(
          reviewerIds.map((rid) => ({
            recipient: rid,
            type: "colloquium_assigned",
            title: "Colloquium Reviewer Assignment",
            message: `You have been assigned as a faculty reviewer for "${event.title}".`,
            link: "/faculty/colloquium",
          }))
        );
      } catch (notifErr) {
        console.error("Colloquium notification failed:", notifErr.message);
      }
    }

    const populated = await populateColloquium(Colloquium.findById(event._id));

    await recordAudit({
      req,
      action: "COLLOQUIUM_CREATED",
      category: "colloquium",
      severity: "info",
      targetType: "Colloquium",
      targetId: event._id,
      targetLabel: event.title,
      details: `Created colloquium event (${event.status}, ${reviewerIds.length} reviewers, ${validEntries.length} entries).`,
    });

    return res.status(201).json({
      message: "Colloquium event created.",
      event: populated,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Unable to create colloquium event.",
      error: error.message,
    });
  }
});

/* =========================================
   UPDATE COLLOQUIUM EVENT
   ADMIN ONLY - PUT /api/colloquium/:id
========================================= */

router.put("/:id", protect, adminOnly, async (req, res) => {
  try {
    const event = await Colloquium.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: "Colloquium event not found." });
    }

    const {
      title,
      theme,
      academicYear,
      semester,
      eventDate,
      eventTime,
      modality,
      venue,
      meetingLink,
      audience,
      guidelines,
      description,
      status,
      reviewers,
      entries,
    } = req.body;

    const prevStatus = event.status;
    const prevVenue = event.venue;
    const prevLink = event.meetingLink;
    const prevDate = event.eventDate ? event.eventDate.toISOString() : "";

    if (title !== undefined) event.title = String(title).trim();
    if (theme !== undefined) event.theme = String(theme).trim();
    if (academicYear !== undefined)
      event.academicYear = String(academicYear).trim();
    if (semester !== undefined) event.semester = String(semester).trim();
    if (eventDate !== undefined) event.eventDate = new Date(eventDate);
    if (eventTime !== undefined) event.eventTime = String(eventTime).trim();
    if (["onsite", "online", "hybrid"].includes(modality)) {
      event.modality = modality;
    }
    if (venue !== undefined) event.venue = String(venue).trim();
    if (meetingLink !== undefined)
      event.meetingLink = String(meetingLink).trim();
    if (audience !== undefined) event.audience = String(audience).trim();
    if (guidelines !== undefined) event.guidelines = String(guidelines).trim();
    if (description !== undefined)
      event.description = String(description).trim();
    if (["upcoming", "ongoing", "completed"].includes(status)) {
      event.status = status;
    }

    if (Array.isArray(reviewers)) {
      event.reviewers = reviewers.filter((id) =>
        mongoose.Types.ObjectId.isValid(id)
      );
    }

    if (Array.isArray(entries)) {
      const existingById = new Map(
        event.entries.map((e) => [e._id.toString(), e])
      );
      event.entries = entries
        .filter((e) => e.paper && mongoose.Types.ObjectId.isValid(e.paper))
        .map((e) => {
          const prev = e._id ? existingById.get(String(e._id)) : null;
          return {
            _id: prev ? prev._id : undefined,
            paper: e.paper,
            presenterName: String(e.presenterName || "").trim(),
            scheduleSlot: String(e.scheduleSlot || "").trim(),
            evaluations: prev ? prev.evaluations : [],
            audienceComments: prev ? prev.audienceComments : [],
          };
        });
    }

    await event.save();

    const wentLive = prevStatus !== "ongoing" && event.status === "ongoing";
    const logisticsChanged =
      prevVenue !== event.venue ||
      prevLink !== event.meetingLink ||
      prevDate !== (event.eventDate ? event.eventDate.toISOString() : "");

    if ((wentLive || logisticsChanged) && (event.attendees || []).length > 0) {
      const recipientIds = event.attendees
        .map((a) => String(a.user))
        .filter((uid) => uid && uid !== String(req.user.id));
      if (recipientIds.length > 0) {
        try {
          await Notification.insertMany(
            recipientIds.map((uid) => ({
              recipient: uid,
              type: "colloquium_update",
              title: wentLive
                ? "Colloquium Session Started"
                : "Colloquium Schedule Updated",
              message: wentLive
                ? `"${event.title}" is now ongoing! Join via the Colloquium page.`
                : `"${event.title}" venue, schedule, or meeting link was updated.`,
              link: "/colloquium",
            }))
          );
        } catch (notifErr) {
          console.error("Attendee notification failed:", notifErr.message);
        }
      }
    }

    await recordAudit({
      req,
      action: "COLLOQUIUM_UPDATED",
      category: "colloquium",
      severity: "info",
      targetType: "Colloquium",
      targetId: event._id,
      targetLabel: event.title,
      details: `Updated colloquium event (status: ${event.status}, ${event.entries?.length || 0} entries).`,
    });

    const populated = await populateColloquium(Colloquium.findById(event._id));

    return res.json({
      message: "Colloquium event updated.",
      event: populated,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Unable to update colloquium event.",
      error: error.message,
    });
  }
});

/* =========================================
   TOGGLE / RSVP ATTENDANCE FOR COLLOQUIUM
   POST /api/colloquium/:id/rsvp
========================================= */

router.post("/:id/rsvp", protect, async (req, res) => {
  try {
    const event = await Colloquium.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: "Colloquium event not found." });
    }

    const userId = String(req.user.id);
    const existingIdx = (event.attendees || []).findIndex(
      (a) => String(a.user) === userId
    );
    const alreadyAttending = existingIdx >= 0;

    if (event.status === "completed" && !alreadyAttending) {
      return res.status(400).json({
        message: "This colloquium session has already ended.",
      });
    }

    const desired =
      typeof req.body?.attending === "boolean"
        ? req.body.attending
        : !alreadyAttending;

    if (desired && !alreadyAttending) {
      event.attendees.push({ user: req.user.id, joinedAt: new Date() });
    } else if (!desired && alreadyAttending) {
      event.attendees.splice(existingIdx, 1);
    }

    await event.save();
    const populated = await populateColloquium(Colloquium.findById(event._id));

    await recordAudit({
      req,
      action: desired ? "COLLOQUIUM_RSVP_JOINED" : "COLLOQUIUM_RSVP_CANCELLED",
      category: "colloquium",
      severity: "info",
      targetType: "Colloquium",
      targetId: event._id,
      targetLabel: event.title,
      details: desired
        ? "Registered attendance for colloquium meeting."
        : "Cancelled attendance RSVP for colloquium meeting.",
    });

    return res.json({
      attending: desired,
      attendeesCount: (populated?.attendees || []).length,
      message: desired
        ? "You are now registered to attend this colloquium."
        : "Your attendance RSVP has been cancelled.",
      event: populated,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Unable to update attendance.",
      error: error.message,
    });
  }
});

/* =========================================
   POST AUDIENCE Q&A / COMMENT ON ENTRY
   POST /api/colloquium/:id/entries/:entryId/comments
========================================= */

router.post("/:id/entries/:entryId/comments", protect, async (req, res) => {
  try {
    const text = String(req.body?.message || "").trim();
    if (!text) {
      return res.status(400).json({ message: "Please enter a question or comment." });
    }
    if (text.length > 500) {
      return res.status(400).json({
        message: "Comment must be 500 characters or fewer.",
      });
    }

    const event = await Colloquium.findById(req.params.id).populate(
      "entries.paper",
      "title uploadedBy"
    );
    if (!event) {
      return res.status(404).json({ message: "Colloquium event not found." });
    }

    const entry = event.entries.id(req.params.entryId);
    if (!entry) {
      return res.status(404).json({ message: "Presentation entry not found." });
    }

    const actor = await User.findById(req.user.id).select("name role program");
    entry.audienceComments.push({
      author: req.user.id,
      authorName: actor?.name || "CICS Member",
      authorRole: actor?.role || req.user.role || "student",
      authorProgram: actor?.program || "",
      message: text,
      createdAt: new Date(),
    });

    await event.save();

    const authorId = entry.paper?.uploadedBy
      ? String(entry.paper.uploadedBy)
      : "";
    if (authorId && authorId !== String(req.user.id)) {
      try {
        await Notification.create({
          recipient: authorId,
          type: "colloquium_question",
          paper: entry.paper?._id || null,
          title: "New Colloquium Q&A Comment",
          message: `${actor?.name || "A participant"} commented on "${
            entry.paper?.title || "your presentation"
          }" in ${event.title}.`,
          link: "/colloquium",
        });
      } catch (notifErr) {
        console.error("Comment notification failed:", notifErr.message);
      }
    }

    const populated = await populateColloquium(Colloquium.findById(event._id));
    return res.status(201).json({
      message: "Question / comment posted.",
      event: populated,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Unable to post comment.",
      error: error.message,
    });
  }
});

/* =========================================
   SUBMIT FACULTY EVALUATION FOR AN ENTRY
   POST /api/colloquium/:id/entries/:entryId/evaluate
========================================= */

router.post(
  "/:id/entries/:entryId/evaluate",
  protect,
  facultyOrAdmin,
  async (req, res) => {
    try {
      const { score, recommendation, comments } = req.body;
      const numericScore = Number(score);

      if (
        Number.isNaN(numericScore) ||
        numericScore < 0 ||
        numericScore > 100
      ) {
        return res.status(400).json({
          message: "Please enter a valid score between 0 and 100.",
        });
      }

      const event = await Colloquium.findById(req.params.id);
      if (!event) {
        return res.status(404).json({ message: "Colloquium event not found." });
      }

      if (req.user.role === "faculty") {
        const facultyUser = await User.findById(req.user.id).select(
          "name isAuthorizedReviewer"
        );
        const isAssigned = event.reviewers.some((r) =>
          r.equals(req.user.id)
        );
        if (!isAssigned && !facultyUser?.isAuthorizedReviewer) {
          return res.status(403).json({
            message:
              "You must be assigned to this colloquium or authorized as a reviewer.",
          });
        }
      }

      const entry = event.entries.id(req.params.entryId);
      if (!entry) {
        return res.status(404).json({ message: "Paper entry not found." });
      }

      const rec = ["approve", "revise", "decline"].includes(recommendation)
        ? recommendation
        : "approve";

      const existingIdx = entry.evaluations.findIndex(
        (ev) => ev.reviewer && ev.reviewer.toString() === req.user.id
      );

      const evalData = {
        reviewer: req.user.id,
        reviewerName: req.user.name || "Faculty Reviewer",
        score: numericScore,
        recommendation: rec,
        comments: String(comments || "").trim(),
        evaluatedAt: new Date(),
      };

      if (existingIdx >= 0) {
        entry.evaluations[existingIdx] = evalData;
      } else {
        entry.evaluations.push(evalData);
      }

      await event.save();

      const populated = await populateColloquium(Colloquium.findById(event._id));

      return res.json({
        message: "Evaluation saved.",
        event: populated,
      });
    } catch (error) {
      return res.status(500).json({
        message: "Unable to save evaluation.",
        error: error.message,
      });
    }
  }
);

/* =========================================
   DELETE COLLOQUIUM EVENT
   ADMIN ONLY - DELETE /api/colloquium/:id
========================================= */

router.delete("/:id", protect, adminOnly, async (req, res) => {
  try {
    const deleted = await Colloquium.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Colloquium event not found." });
    }

    await recordAudit({
      req,
      action: "COLLOQUIUM_DELETED",
      category: "colloquium",
      severity: "critical",
      targetType: "Colloquium",
      targetId: deleted._id,
      targetLabel: deleted.title,
      details: `Deleted colloquium event scheduled on ${deleted.eventDate ? new Date(deleted.eventDate).toLocaleDateString() : "N/A"}.`,
    });

    return res.json({ message: "Colloquium event deleted." });
  } catch (error) {
    return res.status(500).json({
      message: "Unable to delete colloquium event.",
      error: error.message,
    });
  }
});

module.exports = router;
