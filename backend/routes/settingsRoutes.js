const express = require("express");
const AcademicConfig = require("../models/AcademicConfig");
const { protect, adminOnly } = require("../middleware/auth");
const { recordAudit } = require("../utils/auditLogger");

const router = express.Router();

async function getOrCreateConfig() {
  let config = await AcademicConfig.findOne({ key: "default" });
  if (!config) {
    config = await AcademicConfig.create({ key: "default" });
  }
  return config;
}

/* =========================================
   GET DYNAMIC ACADEMIC CONFIG
   GET /api/settings/academic
========================================= */

router.get("/academic", async (req, res) => {
  try {
    const config = await getOrCreateConfig();
    return res.json(config);
  } catch (error) {
    return res.status(500).json({
      message: "Unable to load academic configuration.",
      error: error.message,
    });
  }
});

/* =========================================
   UPDATE DYNAMIC ACADEMIC CONFIG
   ADMIN ONLY - PUT /api/settings/academic
========================================= */

router.put("/academic", protect, adminOnly, async (req, res) => {
  try {
    const {
      collegeCode,
      collegeName,
      programs,
      semesters,
      activeAcademicYear,
      activeSemester,
    } = req.body;

    const config = await getOrCreateConfig();

    if (collegeCode !== undefined && String(collegeCode).trim()) {
      config.collegeCode = String(collegeCode).trim().toUpperCase();
    }
    if (collegeName !== undefined && String(collegeName).trim()) {
      config.collegeName = String(collegeName).trim();
    }

    if (Array.isArray(programs) && programs.length > 0) {
      const cleanedPrograms = programs
        .map((p) => ({
          code: String(p.code || "").trim().toUpperCase(),
          name: String(p.name || "").trim(),
          active: p.active !== false,
        }))
        .filter((p) => p.code && p.name);

      if (cleanedPrograms.length === 0) {
        return res.status(400).json({
          message: "At least one valid program is required.",
        });
      }
      config.programs = cleanedPrograms;
    }

    if (Array.isArray(semesters) && semesters.length > 0) {
      const cleanedSemesters = semesters
        .map((s) => String(s || "").trim())
        .filter(Boolean);
      if (cleanedSemesters.length === 0) {
        return res.status(400).json({
          message: "At least one semester label is required.",
        });
      }
      config.semesters = cleanedSemesters;
    }

    if (activeAcademicYear !== undefined && String(activeAcademicYear).trim()) {
      config.activeAcademicYear = String(activeAcademicYear).trim();
    }
    if (activeSemester !== undefined && String(activeSemester).trim()) {
      config.activeSemester = String(activeSemester).trim();
    }

    await config.save();

    await recordAudit({
      req,
      action: "ACADEMIC_CONFIG_UPDATED",
      category: "settings",
      severity: "warning",
      targetType: "AcademicConfig",
      targetId: config._id,
      targetLabel: `${config.collegeCode} · ${config.activeAcademicYear}`,
      details: `Updated academic config (${config.activeAcademicYear}, ${config.activeSemester}, ${config.programs?.length || 0} programs).`,
    });

    return res.json({
      message: "Academic configuration updated successfully.",
      config,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Unable to update academic configuration.",
      error: error.message,
    });
  }
});

module.exports = router;
