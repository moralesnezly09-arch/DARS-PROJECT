const mongoose = require("mongoose");

const evaluationSchema = new mongoose.Schema(
  {
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    reviewerName: {
      type: String,
      default: "",
    },
    score: {
      type: Number,
      min: 0,
      max: 100,
      required: true,
    },
    recommendation: {
      type: String,
      enum: ["approve", "revise", "decline"],
      default: "approve",
    },
    comments: {
      type: String,
      default: "",
      trim: true,
    },
    evaluatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const entrySchema = new mongoose.Schema(
  {
    paper: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Paper",
      required: true,
    },
    presenterName: {
      type: String,
      default: "",
      trim: true,
    },
    scheduleSlot: {
      type: String,
      default: "",
      trim: true,
    },
    evaluations: {
      type: [evaluationSchema],
      default: [],
    },
    audienceComments: [
      {
        author: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        authorName: {
          type: String,
          default: "",
          trim: true,
        },
        authorRole: {
          type: String,
          default: "student",
        },
        authorProgram: {
          type: String,
          default: "",
        },
        message: {
          type: String,
          required: true,
          trim: true,
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  { _id: true }
);

const colloquiumSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    theme: {
      type: String,
      default: "",
      trim: true,
    },
    college: {
      type: String,
      default: "CICS",
      trim: true,
    },
    academicYear: {
      type: String,
      default: "",
      trim: true,
    },
    semester: {
      type: String,
      default: "1st Semester",
      trim: true,
    },
    eventDate: {
      type: Date,
      required: true,
    },
    eventTime: {
      type: String,
      default: "",
      trim: true,
    },
    modality: {
      type: String,
      enum: ["onsite", "online", "hybrid"],
      default: "onsite",
    },
    venue: {
      type: String,
      default: "",
      trim: true,
    },
    meetingLink: {
      type: String,
      default: "",
      trim: true,
    },
    audience: {
      type: String,
      default: "CICS Faculty & Students (BSIT / BSIS)",
      trim: true,
    },
    guidelines: {
      type: String,
      default: "",
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    status: {
      type: String,
      enum: ["upcoming", "ongoing", "completed"],
      default: "upcoming",
    },
    reviewers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    attendees: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        joinedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    entries: {
      type: [entrySchema],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Colloquium", colloquiumSchema);
