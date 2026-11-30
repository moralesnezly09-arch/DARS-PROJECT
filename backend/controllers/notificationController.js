const mongoose = require("mongoose");
const Notification = require("../models/Notification");

async function getNotifications(req, res) {
  try {
    const notifications = await Notification.find({
      recipient: req.user.id,
    })
      .populate("student", "name email")
      .populate("paper", "title author year course")
      .sort({ createdAt: -1 })
      .limit(30);

    const unreadCount = await Notification.countDocuments({
      recipient: req.user.id,
      isRead: false,
    });

    return res.json({
      notifications,
      unreadCount,
    });
  } catch (error) {
    console.error("Load notifications failed:", error.message);

    return res.status(500).json({
      message: "Unable to load notifications.",
    });
  }
}

async function markAllRead(req, res) {
  try {
    await Notification.updateMany(
      {
        recipient: req.user.id,
        isRead: false,
      },
      {
        $set: { isRead: true },
      }
    );

    return res.json({
      message: "All notifications marked as read.",
    });
  } catch (error) {
    console.error("Mark all notifications failed:", error.message);

    return res.status(500).json({
      message: "Unable to update notifications.",
    });
  }
}

async function markRead(req, res) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid notification.",
      });
    }

    const notification = await Notification.findOneAndUpdate(
      {
        _id: req.params.id,
        recipient: req.user.id,
      },
      {
        $set: { isRead: true },
      },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({
        message: "Notification not found.",
      });
    }

    return res.json({
      message: "Notification marked as read.",
      notification,
    });
  } catch (error) {
    console.error("Mark notification failed:", error.message);

    return res.status(500).json({
      message: "Unable to update notification.",
    });
  }
}

async function deleteNotification(req, res) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid notification.",
      });
    }

    const notification = await Notification.findOneAndDelete({
      _id: req.params.id,
      recipient: req.user.id,
    });

    if (!notification) {
      return res.status(404).json({
        message: "Notification not found.",
      });
    }

    return res.json({
      message: "Notification deleted.",
    });
  } catch (error) {
    console.error("Delete notification failed:", error.message);

    return res.status(500).json({
      message: "Unable to delete notification.",
    });
  }
}

async function deleteAllNotifications(req, res) {
  try {
    await Notification.deleteMany({
      recipient: req.user.id,
    });

    return res.json({
      message: "All notifications deleted.",
    });
  } catch (error) {
    console.error("Delete all notifications failed:", error.message);

    return res.status(500).json({
      message: "Unable to delete notifications.",
    });
  }
}

module.exports = {
  getNotifications,
  markAllRead,
  markRead,
  deleteNotification,
  deleteAllNotifications,
};