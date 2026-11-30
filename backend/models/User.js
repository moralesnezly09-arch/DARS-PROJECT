const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    studentId: {
      type: String,
      unique: true,
      sparse: true,
    },
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["student", "admin"],
      default: "student",
    },
    bookmarks: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Paper" }],
      default: [],
    },
    bookmarkCollections: [
      {
        name: {
          type: String,
          required: true,
          trim: true,
        },
        papers: [
          {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Paper",
          },
        ],
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    recentlyViewed: [
      {
        paper: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Paper",
        },
        viewedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    year: {
      type: String,
      default: "",
    },
    program: {
      type: String,
      default: "",
    },
    profilePicture: {
      type: String,
      default: null,
    },
    resetPasswordCode: {
      type: String,
      default: null,
    },
    resetPasswordExpires: {
      type: Date,
      default: null,
    },
    searchHistory: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);