const express = require("express");
const AuditLog = require("../models/AuditLog");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

const ALLOWED_CATEGORIES = ["paper", "user", "security", "settings", "colloquium"];
const ALLOWED_SEVERITIES = ["info", "warning", "critical"];

/* =========================================
   GET IMMUTABLE ADMIN AUDIT TRAIL & SECURITY LOG
   ADMIN ONLY - GET /api/audit-logs
========================================= */

router.get("/", protect, adminOnly, async (req, res) => {
  try {
    const { category, severity, search = "", page = 1, limit = 20 } = req.query;

    const filter = {};
    if (category && ALLOWED_CATEGORIES.includes(String(category).trim())) {
      filter.category = String(category).trim();
    }
    if (severity && ALLOWED_SEVERITIES.includes(String(severity).trim())) {
      filter.severity = String(severity).trim();
    }
    if (String(search).trim()) {
      const escaped = String(search)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { action: { $regex: escaped, $options: "i" } },
        { actorName: { $regex: escaped, $options: "i" } },
        { actorEmail: { $regex: escaped, $options: "i" } },
        { targetLabel: { $regex: escaped, $options: "i" } },
        { details: { $regex: escaped, $options: "i" } },
        { ipAddress: { $regex: escaped, $options: "i" } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const [total, logs, totalLogs, criticalCount, securityCount, last24hCount] =
      await Promise.all([
        AuditLog.countDocuments(filter),
        AuditLog.find(filter)
          .sort({ createdAt: -1 })
          .skip((pageNum - 1) * limitNum)
          .limit(limitNum)
          .lean(),
        AuditLog.countDocuments(),
        AuditLog.countDocuments({ severity: "critical" }),
        AuditLog.countDocuments({ category: "security" }),
        AuditLog.countDocuments({ createdAt: { $gte: since24h } }),
      ]);

    return res.json({
      logs,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
      summary: {
        totalLogs,
        criticalCount,
        securityCount,
        last24hCount,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: "Unable to load audit logs.",
      error: error.message,
    });
  }
});

module.exports = router;
