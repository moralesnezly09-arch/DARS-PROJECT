const express = require("express");
const { protect } = require("../middleware/auth");

const {
  getNotifications,
  markAllRead,
  markRead,
  deleteNotification,
  deleteAllNotifications,
} = require("../controllers/notificationController");

const router = express.Router();

router.get("/", protect, getNotifications);

router.patch("/read-all", protect, markAllRead);

router.delete("/", protect, deleteAllNotifications);

router.delete("/:id", protect, deleteNotification);

router.patch("/:id/read", protect, markRead);

module.exports = router;