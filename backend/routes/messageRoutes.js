const express = require("express");
const { protect, adminOnly } = require("../middleware/auth");

const {
  createConversation,
  getStudentConversations,
  getStudentConversation,
  replyAsStudent,
  getAdminConversations,
  getAdminStudentConversations,
  getAdminConversation,
  replyAsAdmin,
  deleteStudentConversation,
  deleteAdminConversation,
} = require("../controllers/messageController");

const router = express.Router();

router.post("/", protect, createConversation);

router.get("/my", protect, getStudentConversations);

router.get(
  "/admin/all",
  protect,
  adminOnly,
  getAdminConversations
);

router.get(
  "/admin/student/:studentId/conversations",
  protect,
  adminOnly,
  getAdminStudentConversations
);

router.delete(
  "/admin/:id",
  protect,
  adminOnly,
  deleteAdminConversation
);

router.get(
  "/admin/:id",
  protect,
  adminOnly,
  getAdminConversation
);

router.post(
  "/admin/:id/reply",
  protect,
  adminOnly,
  replyAsAdmin
);

router.delete(
  "/:id",
  protect,
  deleteStudentConversation
);

router.post("/:id/reply", protect, replyAsStudent);

router.get("/:id", protect, getStudentConversation);

module.exports = router;