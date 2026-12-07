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
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["student", "faculty", "admin"],
      default: "student",
    },
    college: {
      type: String,
      default: "CICS",
      trim: true,
    },
    // Faculty-specific fields
    contactNumber: {
      type: String,
      default: "",
      trim: true,
    },
    academicRank: {
      type: String,
      default: "",
      trim: true,
    },
    birthday: {
      type: String,
      default: "",
      trim: true,
    },
    isAuthorizedReviewer: {
      type: Boolean,
      default: false,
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
    avatarData: {
      data: {
        type: Buffer,
        select: false,
      },
      contentType: {
        type: String,
        default: "",
        select: false,
      },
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
