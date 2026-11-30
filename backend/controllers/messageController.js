
const mongoose = require("mongoose");
const Conversation = require("../models/Conversation");
const Notification = require("../models/Notification");
const User = require("../models/User");

const SUPPORT_SUBJECT = "DARS Support";

async function notifyAdmins(title, message, studentId) {
  try {
    const admins = await User.find({ role: "admin" }).select("_id");

    if (!admins.length) return;

    await Notification.insertMany(
      admins.map((admin) => ({
        recipient: admin._id,
        type: "new_message",
        student: studentId,
        title,
        message,
        link: "/admin/messages",
      }))
    );
  } catch (error) {
    console.error("Admin notification failed:", error.message);
  }
}

/*
  Gets or creates one unified support conversation per student.

  If the student has old subject-based conversations, their messages
  are combined into the oldest conversation and sorted by date.
*/
async function getUnifiedConversation(studentId) {
  const conversations = await Conversation.find({
    student: studentId,
  }).sort({ createdAt: 1 });

  if (!conversations.length) return null;

  const mainConversation = conversations[0];

  if (conversations.length > 1) {
    const allMessages = conversations.flatMap((conversation) =>
      (conversation.messages || []).map((message) => message)
    );

    const uniqueMessages = new Map();

    allMessages.forEach((message) => {
      const key = message._id
        ? message._id.toString()
        : `${message.senderRole}-${message.createdAt}-${message.body}`;

      if (!uniqueMessages.has(key)) {
        uniqueMessages.set(key, message);
      }
    });

    const mergedMessages = Array.from(uniqueMessages.values()).sort(
      (a, b) =>
        new Date(a.createdAt || 0) - new Date(b.createdAt || 0)
    );

    mainConversation.messages = mergedMessages;

    const latestMessageDate = conversations.reduce(
      (latest, conversation) => {
        const date = new Date(conversation.lastMessageAt || 0);
        return date > latest ? date : latest;
      },
      new Date(0)
    );

    mainConversation.lastMessageAt = latestMessageDate;
    mainConversation.subject = SUPPORT_SUBJECT;

    // Keep the chat hidden only if it was hidden in every old thread.
    mainConversation.deletedByStudent = conversations.every(
      (conversation) => conversation.deletedByStudent === true
    );

    mainConversation.deletedByAdmin = conversations.every(
      (conversation) => conversation.deletedByAdmin === true
    );

    await mainConversation.save();

    const duplicateIds = conversations
      .slice(1)
      .map((conversation) => conversation._id);

    await Conversation.deleteMany({
      _id: { $in: duplicateIds },
    });
  } else if (mainConversation.subject !== SUPPORT_SUBJECT) {
    mainConversation.subject = SUPPORT_SUBJECT;
    await mainConversation.save();
  }

  return mainConversation;
}

async function createConversation(req, res) {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Only students can send messages.",
      });
    }

    const body =
      typeof req.body.message === "string"
        ? req.body.message.trim()
        : "";

    if (!body) {
      return res.status(400).json({
        message: "Please enter your message.",
      });
    }

    if (body.length > 4000) {
      return res.status(400).json({
        message: "Your message must not exceed 4,000 characters.",
      });
    }

    let conversation = await getUnifiedConversation(req.user.id);

    if (conversation) {
      conversation.messages.push({
        sender: req.user.id,
        senderRole: "student",
        body,
        readByStudent: true,
        readByAdmin: false,
      });

      conversation.lastMessageAt = new Date();
      conversation.deletedByStudent = false;
      conversation.deletedByAdmin = false;

      await conversation.save();
    } else {
      conversation = await Conversation.create({
        student: req.user.id,
        subject: SUPPORT_SUBJECT,
        messages: [
          {
            sender: req.user.id,
            senderRole: "student",
            body,
            readByStudent: true,
            readByAdmin: false,
          },
        ],
        lastMessageAt: new Date(),
      });
    }

    const student = await User.findById(req.user.id).select("name");

    await notifyAdmins(
      "New student message",
      `${student?.name || "A student"} sent a support message.`,
      req.user.id
    );

    return res.status(201).json({
      message: "Your message has been sent.",
      conversation,
    });
  } catch (error) {
    console.error("Create conversation failed:", error.message);

    return res.status(500).json({
      message: "Unable to send your message.",
    });
  }
}

async function getStudentConversations(req, res) {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Student access only.",
      });
    }

    const conversation = await getUnifiedConversation(req.user.id);

    if (!conversation || conversation.deletedByStudent) {
      return res.json([]);
    }

    return res.json([conversation]);
  } catch (error) {
    console.error("Load student conversations failed:", error.message);

    return res.status(500).json({
      message: "Unable to load your messages.",
    });
  }
}

async function getStudentConversation(req, res) {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Student access only.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid conversation.",
      });
    }

    const conversation = await getUnifiedConversation(req.user.id);

    if (
      !conversation ||
      conversation._id.toString() !== req.params.id ||
      conversation.deletedByStudent
    ) {
      return res.status(404).json({
        message: "Conversation not found.",
      });
    }

    conversation.messages.forEach((message) => {
      if (message.senderRole === "admin") {
        message.readByStudent = true;
      }
    });

    await conversation.save();

    return res.json(conversation);
  } catch (error) {
    console.error("Open student conversation failed:", error.message);

    return res.status(500).json({
      message: "Unable to open this conversation.",
    });
  }
}

async function replyAsStudent(req, res) {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Student access only.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid conversation.",
      });
    }

    const body =
      typeof req.body.message === "string"
        ? req.body.message.trim()
        : "";

    if (!body || body.length > 4000) {
      return res.status(400).json({
        message: "Please enter a message up to 4,000 characters.",
      });
    }

    const conversation = await getUnifiedConversation(req.user.id);

    if (
      !conversation ||
      conversation._id.toString() !== req.params.id ||
      conversation.deletedByStudent
    ) {
      return res.status(404).json({
        message: "Conversation not found.",
      });
    }

    conversation.messages.push({
      sender: req.user.id,
      senderRole: "student",
      body,
      readByStudent: true,
      readByAdmin: false,
    });

    conversation.lastMessageAt = new Date();
    conversation.deletedByAdmin = false;

    await conversation.save();

    const student = await User.findById(req.user.id).select("name");

    await notifyAdmins(
      "New student reply",
      `${student?.name || "A student"} sent a new support message.`,
      req.user.id
    );

    return res.status(201).json({
      message: "Your reply has been sent.",
      conversation,
    });
  } catch (error) {
    console.error("Student reply failed:", error.message);

    return res.status(500).json({
      message: "Unable to send your reply.",
    });
  }
}

async function getAdminConversations(req, res) {
  try {
    const studentIds = await Conversation.distinct("student", {
      deletedByAdmin: { $ne: true },
    });

    const result = [];

    for (const studentId of studentIds) {
      const conversation = await getUnifiedConversation(studentId);

      if (!conversation || conversation.deletedByAdmin) continue;

      const student = await User.findOne({
        _id: studentId,
        role: "student",
      }).select("name email studentId profilePicture");

      if (!student) continue;

      const messages = conversation.messages || [];

      const unreadCount = messages.filter(
        (message) =>
          message.senderRole === "student" &&
          !message.readByAdmin
      ).length;

      result.push({
        _id: student._id,
        student,
        subject: SUPPORT_SUBJECT,
        lastMessage: messages[messages.length - 1] || null,
        lastMessageAt: conversation.lastMessageAt,
        unreadCount,
        conversationCount: 1,
      });
    }

    result.sort(
      (a, b) =>
        new Date(b.lastMessageAt || 0) -
        new Date(a.lastMessageAt || 0)
    );

    return res.json(result);
  } catch (error) {
    console.error("Load admin inbox failed:", error.message);

    return res.status(500).json({
      message: "Unable to load the inbox.",
    });
  }
}

async function getAdminStudentConversations(req, res) {
  try {
    const { studentId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      return res.status(400).json({
        message: "Invalid student.",
      });
    }

    const student = await User.findOne({
      _id: studentId,
      role: "student",
    }).select("name email studentId profilePicture");

    if (!student) {
      return res.status(404).json({
        message: "Student not found.",
      });
    }

    const conversation = await getUnifiedConversation(studentId);

    if (!conversation || conversation.deletedByAdmin) {
      return res.status(404).json({
        message: "Conversation not found.",
      });
    }

    let hasChanges = false;

    conversation.messages.forEach((message) => {
      if (
        message.senderRole === "student" &&
        !message.readByAdmin
      ) {
        message.readByAdmin = true;
        hasChanges = true;
      }
    });

    if (hasChanges) {
      await conversation.save();
    }

    return res.json({
      student,
      conversation,
    });
  } catch (error) {
    console.error("Load student conversation failed:", error.message);

    return res.status(500).json({
      message: "Unable to open this student's chat.",
    });
  }
}

async function getAdminConversation(req, res) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid conversation.",
      });
    }

    const conversation = await Conversation.findOne({
      _id: req.params.id,
      deletedByAdmin: { $ne: true },
    }).populate("student", "name email studentId profilePicture");

    if (!conversation) {
      return res.status(404).json({
        message: "Conversation not found.",
      });
    }

    conversation.messages.forEach((message) => {
      if (message.senderRole === "student") {
        message.readByAdmin = true;
      }
    });

    await conversation.save();

    return res.json(conversation);
  } catch (error) {
    console.error("Open admin conversation failed:", error.message);

    return res.status(500).json({
      message: "Unable to open this conversation.",
    });
  }
}

async function replyAsAdmin(req, res) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid conversation.",
      });
    }

    const body =
      typeof req.body.message === "string"
        ? req.body.message.trim()
        : "";

    if (!body || body.length > 4000) {
      return res.status(400).json({
        message: "Please enter a message up to 4,000 characters.",
      });
    }

    const conversation = await Conversation.findOne({
      _id: req.params.id,
      deletedByAdmin: { $ne: true },
    });

    if (!conversation) {
      return res.status(404).json({
        message: "Conversation not found.",
      });
    }

    conversation.messages.push({
      sender: req.user.id,
      senderRole: "admin",
      body,
      readByStudent: false,
      readByAdmin: true,
    });

    conversation.lastMessageAt = new Date();
    conversation.deletedByStudent = false;

    await conversation.save();

    try {
      await Notification.create({
        recipient: conversation.student,
        type: "admin_reply",
        title: "The administrator replied",
        message: "You received a new reply from DARS support.",
        link: "/messages",
      });
    } catch (error) {
      console.error("Student notification failed:", error.message);
    }

    return res.status(201).json({
      message: "Your reply has been sent.",
      conversation,
    });
  } catch (error) {
    console.error("Admin reply failed:", error.message);

    return res.status(500).json({
      message: "Unable to send your reply.",
    });
  }
}

async function deleteStudentConversation(req, res) {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Student access only.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid conversation.",
      });
    }

    const conversation = await getUnifiedConversation(req.user.id);

    if (
      !conversation ||
      conversation._id.toString() !== req.params.id
    ) {
      return res.status(404).json({
        message: "Conversation not found.",
      });
    }

    conversation.deletedByStudent = true;
    await conversation.save();

    return res.json({
      message: "Conversation removed from your inbox.",
    });
  } catch (error) {
    console.error("Delete student conversation failed:", error.message);

    return res.status(500).json({
      message: "Unable to delete this conversation.",
    });
  }
}

async function deleteAdminConversation(req, res) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid conversation.",
      });
    }

    const conversation = await Conversation.findById(req.params.id);

    if (!conversation) {
      return res.status(404).json({
        message: "Conversation not found.",
      });
    }

    const unifiedConversation = await getUnifiedConversation(
      conversation.student
    );

    if (
      !unifiedConversation ||
      unifiedConversation._id.toString() !== req.params.id
    ) {
      return res.status(404).json({
        message: "Conversation not found.",
      });
    }

    unifiedConversation.deletedByAdmin = true;
    await unifiedConversation.save();

    return res.json({
      message: "Conversation removed from your inbox.",
    });
  } catch (error) {
    console.error("Delete admin conversation failed:", error.message);

    return res.status(500).json({
      message: "Unable to delete this conversation.",
    });
  }
}

module.exports = {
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
};