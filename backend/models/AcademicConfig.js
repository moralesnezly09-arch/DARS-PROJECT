const mongoose = require("mongoose");

const academicConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      default: "default",
    },
    collegeCode: {
      type: String,
      default: "CICS",
      trim: true,
    },
    collegeName: {
      type: String,
      default: "College of Information and Computing Sciences",
      trim: true,
    },
    programs: {
      type: [
        {
          code: { type: String, required: true, trim: true, uppercase: true },
          name: { type: String, required: true, trim: true },
          active: { type: Boolean, default: true },
        },
      ],
      default: [
        {
          code: "BSIT",
          name: "Bachelor of Science in Information Technology",
          active: true,
        },
        {
          code: "BSIS",
          name: "Bachelor of Science in Information Systems",
          active: true,
        },
      ],
    },
    semesters: {
      type: [String],
      default: ["1st Semester", "2nd Semester", "Summer"],
    },
    activeAcademicYear: {
      type: String,
      default: () => {
        const y = new Date().getFullYear();
        return `${y}-${y + 1}`;
      },
    },
    activeSemester: {
      type: String,
      default: "1st Semester",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AcademicConfig", academicConfigSchema);
