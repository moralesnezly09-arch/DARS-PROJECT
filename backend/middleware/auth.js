const jwt = require("jsonwebtoken");
const User = require("../models/User");

function protect(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Not authorized. Please log in.",
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token.",
    });
  }
}

function adminOnly(req, res, next) {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      message: "Admin access only.",
    });
  }
  next();
}

async function reviewerOrAdmin(req, res, next) {
  if (req.user.role === "admin") {
    return next();
  }

  if (req.user.role === "faculty") {
    try {
      const facultyUser = await User.findById(req.user.id).select(
        "role isAuthorizedReviewer"
      );
      if (facultyUser && facultyUser.isAuthorizedReviewer) {
        return next();
      }
      return res.status(403).json({
        message:
          "Your faculty account is awaiting administrator reviewer authorization.",
      });
    } catch (err) {
      return res.status(500).json({ message: "Authorization check failed." });
    }
  }

  return res.status(403).json({
    message: "Authorized faculty or administrator access only.",
  });
}

function facultyOrAdmin(req, res, next) {
  if (req.user.role === "admin" || req.user.role === "faculty") {
    return next();
  }
  return res.status(403).json({
    message: "Faculty or administrator access only.",
  });
}

module.exports = {
  protect,
  adminOnly,
  reviewerOrAdmin,
  facultyOrAdmin,
};
