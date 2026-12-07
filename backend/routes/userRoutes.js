
const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const path = require("path");
const fs = require("fs");

const User = require("../models/User");
const { protect, adminOnly } = require("../middleware/auth");
const {
  avatarUpload,
  removeUploadedFile,
  unlinkPublicUpload,
} = require("../middleware/upload");
const {
  isCicsProgram,
  normalizeProgram,
} = require("../constants/academic");
const { recordAudit } = require("../utils/auditLogger");

const router = express.Router();

/* =========================================
   SERVE USER AVATAR FROM MONGODB (OR DISK FALLBACK)
   GET /api/users/avatar/:id
========================================= */

router.get("/avatar/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).end();
    }

    const user = await User.findById(req.params.id).select(
      "+avatarData.data +avatarData.contentType profilePicture"
    );
    if (!user) {
      return res.status(404).end();
    }

    if (user.avatarData?.data && user.avatarData.data.length > 0) {
      res.setHeader("Content-Type", user.avatarData.contentType || "image/jpeg");
      res.setHeader("Cache-Control", "public, max-age=86400");
      return res.send(user.avatarData.data);
    }

    if (user.profilePicture && user.profilePicture.startsWith("/uploads/")) {
      const diskPath = path.join(
        __dirname,
        "..",
        user.profilePicture.replace(/^\//, "")
      );
      if (fs.existsSync(diskPath)) {
        res.setHeader("Cache-Control", "public, max-age=86400");
        return res.sendFile(diskPath);
      }
    }

    return res.status(404).end();
  } catch (error) {
    return res.status(500).end();
  }
});

/* =========================================
   GET USER PROFILE
   GET /api/users/profile
========================================= */

router.get("/profile", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(
      "-password"
    );

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    return res.json(user);
  } catch (error) {
    return res.status(500).json({
      message: "Server error.",
      error: error.message,
    });
  }
});

/* =========================================
   UPDATE USER PROFILE
   PUT /api/users/profile
========================================= */

router.put(
  "/profile",
  protect,
  avatarUpload.single("profilePicture"),
  async (req, res) => {
    try {
      const { name, year, program, contactNumber, academicRank, birthday } =
        req.body;

      const user = await User.findById(req.user.id);

      if (!user) {
        removeUploadedFile(req.file);

        return res.status(404).json({
          message: "User not found.",
        });
      }

      if (name !== undefined) {
        const trimmedName = name.trim();

        if (!trimmedName) {
          removeUploadedFile(req.file);

          return res.status(400).json({
            message: "Name cannot be empty.",
          });
        }

        user.name = trimmedName;
      }

      if (year !== undefined) {
        user.year = year.trim();
      }

      if (contactNumber !== undefined) {
        user.contactNumber = String(contactNumber).trim();
      }

      if (academicRank !== undefined) {
        user.academicRank = String(academicRank).trim();
      }

      if (birthday !== undefined) {
        user.birthday = String(birthday).trim();
      }

      if (program !== undefined && user.role === "student") {
        const normalizedProgram = normalizeProgram(program);

        if (!isCicsProgram(normalizedProgram)) {
          removeUploadedFile(req.file);

          return res.status(400).json({
            message:
              "Please select BSIT or BSIS as your CICS program.",
          });
        }

        user.program = normalizedProgram;
      }

      if (req.file) {
        unlinkPublicUpload(user.profilePicture);
        user.avatarData = {
          data: req.file.buffer,
          contentType: req.file.mimetype || "image/jpeg",
        };
        user.profilePicture = `/api/users/avatar/${user._id}?v=${Date.now()}`;
      }

      await user.save();

      return res.json({
        message: "Profile updated.",
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          studentId: user.studentId,
          role: user.role,
          college: user.college || "CICS",
          year: user.year,
          program: user.program,
          contactNumber: user.contactNumber || "",
          academicRank: user.academicRank || "",
          birthday: user.birthday || "",
          isAuthorizedReviewer: Boolean(user.isAuthorizedReviewer),
          profilePicture: user.profilePicture,
        },
      });
    } catch (error) {
      removeUploadedFile(req.file);

      return res.status(500).json({
        message: "Update failed.",
        error: error.message,
      });
    }
  }
);

/* =========================================
   GET SEARCH HISTORY
   GET /api/users/search-history
========================================= */

router.get("/search-history", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(
      "searchHistory"
    );

    return res.json(user?.searchHistory || []);
  } catch (error) {
    return res.status(500).json({
      message: "Server error.",
      error: error.message,
    });
  }
});

/* =========================================
   CLEAR SEARCH HISTORY
   DELETE /api/users/search-history
========================================= */

router.delete(
  "/search-history",
  protect,
  async (req, res) => {
    try {
      await User.findByIdAndUpdate(req.user.id, {
        searchHistory: [],
      });

      return res.json({
        message: "Search history cleared.",
      });
    } catch (error) {
      return res.status(500).json({
        message: "Server error.",
        error: error.message,
      });
    }
  }
);

/* =========================================
   GET ALL STUDENTS
   ADMIN ONLY
   GET /api/users/students
========================================= */

router.get(
  "/students",
  protect,
  adminOnly,
  async (req, res) => {
    try {
      const students = await User.find({
        role: "student",
      })
        .select(
          "name email studentId year program profilePicture createdAt bookmarks"
        )
        .sort({
          createdAt: -1,
        });

      return res.json(
        students.map((student) => ({
          _id: student._id,
          name: student.name,
          email: student.email,
          studentId: student.studentId,
          year: student.year,
          program: student.program,
          profilePicture: student.profilePicture,
          createdAt: student.createdAt,
          bookmarkCount: (student.bookmarks || []).length,
          isCicsProgram: isCicsProgram(student.program),
        }))
      );
    } catch (error) {
      return res.status(500).json({
        message: "Server error.",
        error: error.message,
      });
    }
  }
);

/* =========================================
   CHANGE PASSWORD
   PUT /api/users/change-password
========================================= */

router.put("/change-password", protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Please enter your current password and a new password.",
      });
    }

    if (String(newPassword).length < 8) {
      return res.status(400).json({
        message: "New password must be at least 8 characters long.",
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Your current password is incorrect.",
      });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();

    await recordAudit({
      req,
      actor: user,
      action: "PASSWORD_CHANGED",
      category: "security",
      severity: "warning",
      targetType: "User",
      targetId: user._id,
      targetLabel: user.email,
      details: `${user.name} (${user.role}) changed their account password.`,
    });

    return res.json({
      message: "Password updated successfully.",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Unable to change password.",
      error: error.message,
    });
  }
});

/* =========================================
   FACULTY MANAGEMENT (ADMIN ONLY)
========================================= */

router.get("/faculty", protect, adminOnly, async (req, res) => {
  try {
    const faculty = await User.find({ role: "faculty" })
      .select(
        "name email contactNumber academicRank birthday college program isAuthorizedReviewer profilePicture createdAt"
      )
      .sort({ createdAt: -1 });

    return res.json(faculty);
  } catch (error) {
    return res.status(500).json({
      message: "Unable to load faculty accounts.",
      error: error.message,
    });
  }
});

router.post("/faculty", protect, adminOnly, async (req, res) => {
  try {
    const {
      name,
      email,
      contactNumber,
      academicRank,
      birthday,
      program,
      password,
      isAuthorizedReviewer = true,
    } = req.body;

    if (
      !name?.trim() ||
      !email?.trim() ||
      !contactNumber?.trim() ||
      !academicRank?.trim() ||
      !birthday?.trim() ||
      !password
    ) {
      return res.status(400).json({
        message:
          "Name, email, contact number, academic rank, birthday, and password are required.",
      });
    }

    if (String(password).length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters long.",
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const faculty = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      contactNumber: contactNumber.trim(),
      academicRank: academicRank.trim(),
      birthday: birthday.trim(),
      college: "CICS",
      program: isCicsProgram(program) ? normalizeProgram(program) : "CICS",
      password: passwordHash,
      role: "faculty",
      isAuthorizedReviewer: Boolean(isAuthorizedReviewer),
    });

    await recordAudit({
      req,
      action: "FACULTY_CREATED",
      category: "user",
      severity: "info",
      targetType: "User",
      targetId: faculty._id,
      targetLabel: `${faculty.name} (${faculty.email})`,
      details: `Created faculty account (${faculty.academicRank}, reviewer authorized: ${faculty.isAuthorizedReviewer}).`,
    });

    return res.status(201).json({
      message: "Faculty account created.",
      faculty: {
        _id: faculty._id,
        name: faculty.name,
        email: faculty.email,
        contactNumber: faculty.contactNumber,
        academicRank: faculty.academicRank,
        birthday: faculty.birthday,
        program: faculty.program,
        isAuthorizedReviewer: faculty.isAuthorizedReviewer,
        createdAt: faculty.createdAt,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: "Unable to create faculty account.",
      error: error.message,
    });
  }
});

router.patch("/faculty/:id/authorize", protect, adminOnly, async (req, res) => {
  try {
    const faculty = await User.findOne({
      _id: req.params.id,
      role: "faculty",
    });

    if (!faculty) {
      return res.status(404).json({ message: "Faculty account not found." });
    }

    faculty.isAuthorizedReviewer =
      req.body.isAuthorizedReviewer !== undefined
        ? Boolean(req.body.isAuthorizedReviewer)
        : !faculty.isAuthorizedReviewer;

    await faculty.save();

    await recordAudit({
      req,
      action: faculty.isAuthorizedReviewer
        ? "REVIEWER_AUTHORIZED"
        : "REVIEWER_REVOKED",
      category: "user",
      severity: "warning",
      targetType: "User",
      targetId: faculty._id,
      targetLabel: `${faculty.name} (${faculty.email})`,
      details: faculty.isAuthorizedReviewer
        ? "Granted faculty paper review permissions."
        : "Revoked faculty paper review permissions.",
    });

    return res.json({
      message: faculty.isAuthorizedReviewer
        ? "Faculty reviewer authorized."
        : "Faculty reviewer authorization revoked.",
      faculty,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Unable to update authorization.",
      error: error.message,
    });
  }
});

router.patch("/:id/role", protect, adminOnly, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID." });
    }

    const { role, academicRank, contactNumber, birthday, program, year, isAuthorizedReviewer } =
      req.body;
    const nextRole = String(role || "").trim().toLowerCase();

    if (!["student", "faculty", "admin"].includes(nextRole)) {
      return res.status(400).json({
        message: "Role must be student, faculty, or admin.",
      });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User account not found." });
    }

    if (String(user._id) === String(req.user.id) && nextRole !== "admin") {
      return res.status(400).json({
        message: "You cannot demote your own administrator account.",
      });
    }

    const previousRole = user.role;
    user.role = nextRole;

    if (nextRole === "faculty") {
      user.college = "CICS";
      user.program = isCicsProgram(user.program) ? user.program : "CICS";
      if (academicRank !== undefined) {
        user.academicRank = String(academicRank).trim();
      }
      if (contactNumber !== undefined) {
        user.contactNumber = String(contactNumber).trim();
      }
      if (birthday !== undefined) {
        user.birthday = String(birthday).trim();
      }
      user.isAuthorizedReviewer =
        isAuthorizedReviewer !== undefined ? Boolean(isAuthorizedReviewer) : true;
    } else if (nextRole === "student") {
      user.isAuthorizedReviewer = false;
      const candidateProgram = program !== undefined ? normalizeProgram(program) : user.program;
      user.program = isCicsProgram(candidateProgram) ? candidateProgram : "BSIT";
      if (year !== undefined) {
        user.year = String(year).trim();
      }
    }

    await user.save();

    await recordAudit({
      req,
      action: "USER_ROLE_CHANGED",
      category: "user",
      severity: nextRole === "admin" ? "critical" : "warning",
      targetType: "User",
      targetId: user._id,
      targetLabel: `${user.name} (${user.email})`,
      details: `Changed user role from ${previousRole} to ${nextRole}.`,
    });

    return res.json({
      message: `${user.name} is now registered as ${
        nextRole === "faculty"
          ? "Faculty Staff"
          : nextRole === "admin"
          ? "Administrator"
          : "Student"
      }.`,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        program: user.program,
        year: user.year,
        academicRank: user.academicRank,
        contactNumber: user.contactNumber,
        isAuthorizedReviewer: user.isAuthorizedReviewer,
        profilePicture: user.profilePicture,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: "Unable to update user role.",
      error: error.message,
    });
  }
});

router.delete("/faculty/:id", protect, adminOnly, async (req, res) => {
  try {
    const deleted = await User.findOneAndDelete({
      _id: req.params.id,
      role: "faculty",
    });

    if (!deleted) {
      return res.status(404).json({ message: "Faculty account not found." });
    }

    await recordAudit({
      req,
      action: "FACULTY_DELETED",
      category: "user",
      severity: "critical",
      targetType: "User",
      targetId: deleted._id,
      targetLabel: `${deleted.name} (${deleted.email})`,
      details: `Removed faculty account (${deleted.academicRank || "Faculty"}).`,
    });

    return res.json({ message: "Faculty account removed." });
  } catch (error) {
    return res.status(500).json({
      message: "Unable to remove faculty account.",
      error: error.message,
    });
  }
});

module.exports = router;