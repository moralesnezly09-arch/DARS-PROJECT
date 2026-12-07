const mongoose = require("mongoose");

const paperSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    author: {
      type: String,
      required: true,
      trim: true,
    },

    year: {
      type: Number,
      required: true,
    },

    college: {
      type: String,
      default: "CICS",
      trim: true,
    },

    course: {
      type: String,
      required: true,
      trim: true,
    },

    semester: {
      type: String,
      default: "1st Semester",
      trim: true,
    },

    adviser: {
      type: String,
      trim: true,
      default: "",
    },

    abstract: {
      type: String,
      required: true,
    },

    keywords: {
      type: [String],
      default: [],
    },

    filePath: {
      type: String,
      required: true,
    },

    approvalSheetPath: {
      type: String,
      default: "",
    },

    fileData: {
      data: { type: Buffer, select: false },
      contentType: { type: String, default: "application/pdf", select: false },
      fileName: { type: String, default: "", select: false },
    },

    approvalSheetData: {
      data: { type: Buffer, select: false },
      contentType: { type: String, default: "", select: false },
      fileName: { type: String, default: "", select: false },
    },

    submissionType: {
      type: String,
      enum: ["proposal", "final"],
      default: "final",
    },

    status: {
      type: String,
      enum: ["pending", "approved", "declined", "archived"],
      default: "approved",
    },

    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    reviewedAt: {
      type: Date,
      default: null,
    },

    reviewRemarks: {
      type: String,
      default: "",
      trim: true,
    },

    viewCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Paper", paperSchema);
