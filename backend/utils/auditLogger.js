const AuditLog = require("../models/AuditLog");
const User = require("../models/User");

function extractIp(req) {
  if (!req) return "";
  const forwarded = req.headers?.["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return String(req.ip || req.socket?.remoteAddress || "").replace(/^::ffff:/, "");
}

async function resolveActor(actor, req) {
  if (actor && (actor.name || actor.email)) {
    return {
      actor: actor._id || actor.id || null,
      actorName: actor.name || actor.email || "Unknown User",
      actorEmail: actor.email || "",
      actorRole: actor.role || "guest",
    };
  }

  const reqUserId = req?.user?.id || req?.user?._id;
  if (reqUserId) {
    try {
      const dbUser = await User.findById(reqUserId).select("name email role");
      if (dbUser) {
        return {
          actor: dbUser._id,
          actorName: dbUser.name || dbUser.email || "User",
          actorEmail: dbUser.email || "",
          actorRole: dbUser.role || req.user.role || "student",
        };
      }
    } catch {
      // Fallback to token claims below
    }
    return {
      actor: reqUserId,
      actorName: req.user.role ? `${req.user.role.toUpperCase()} User` : "User",
      actorEmail: "",
      actorRole: req.user.role || "student",
    };
  }

  return {
    actor: null,
    actorName: "Anonymous / Guest",
    actorEmail: "",
    actorRole: "guest",
  };
}

async function recordAudit({
  req = null,
  actor = null,
  action,
  category,
  severity = "info",
  targetType = "",
  targetId = "",
  targetLabel = "",
  details = "",
}) {
  try {
    if (!action || !category) return null;
    const actorInfo = await resolveActor(actor, req);

    return await AuditLog.create({
      ...actorInfo,
      action: String(action).trim().toUpperCase(),
      category,
      severity: ["info", "warning", "critical"].includes(severity)
        ? severity
        : "info",
      targetType: String(targetType || "").trim(),
      targetId: targetId ? String(targetId) : "",
      targetLabel: String(targetLabel || "").trim().slice(0, 220),
      details: String(details || "").trim().slice(0, 500),
      ipAddress: extractIp(req),
      userAgent: String(req?.headers?.["user-agent"] || "").slice(0, 220),
    });
  } catch (error) {
    console.error("Audit log error:", error.message);
    return null;
  }
}

module.exports = {
  recordAudit,
};
