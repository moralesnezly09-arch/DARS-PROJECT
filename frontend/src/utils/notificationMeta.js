export function formatNotifTime(date, includeYear = false) {
  if (!date) return "";
  const value = new Date(date);
  if (Number.isNaN(value.getTime())) return "";

  const diff = Math.max(0, Date.now() - value.getTime());
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;

  return value.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year:
      includeYear && value.getFullYear() !== new Date().getFullYear()
        ? "numeric"
        : undefined,
  });
}

export function groupNotifications(notifications) {
  const groups = new Map();

  notifications.forEach((notification) => {
    const student = notification.student;
    if (notification.type === "new_message" && student?._id) {
      const studentId = student._id.toString();
      const groupId = `student-${studentId}`;
      if (!groups.has(groupId)) {
        groups.set(groupId, {
          id: groupId,
          type: "student_group",
          student,
          items: [],
          latestNotification: notification,
        });
      }
      const group = groups.get(groupId);
      group.items.push(notification);
      if (
        new Date(notification.createdAt) >
        new Date(group.latestNotification.createdAt)
      ) {
        group.latestNotification = notification;
      }
      return;
    }

    groups.set(`notification-${notification._id}`, {
      id: `notification-${notification._id}`,
      type: "single",
      items: [notification],
      latestNotification: notification,
    });
  });

  return Array.from(groups.values()).sort(
    (a, b) =>
      new Date(b.latestNotification.createdAt) -
      new Date(a.latestNotification.createdAt)
  );
}

const META_MAP = {
  new_message: {
    label: "Message",
    category: "messages",
    tone: "blue",
  },
  admin_reply: {
    label: "Admin Reply",
    category: "messages",
    tone: "blue",
  },
  paper_approved: {
    label: "Approved",
    category: "papers",
    tone: "green",
  },
  paper_declined: {
    label: "Needs Revision",
    category: "papers",
    tone: "red",
  },
  paper_submitted: {
    label: "Submission",
    category: "papers",
    tone: "navy",
  },
  new_paper: {
    label: "New Research",
    category: "papers",
    tone: "navy",
  },
  colloquium_assigned: {
    label: "Colloquium",
    category: "colloquium",
    tone: "teal",
  },
  new_bookmark: {
    label: "Bookmark",
    category: "papers",
    tone: "amber",
  },
  related_research: {
    label: "Related Study",
    category: "papers",
    tone: "blue",
  },
};

export function getNotificationMeta(groupOrItem) {
  if (groupOrItem?.type === "student_group") {
    return META_MAP.new_message;
  }
  const type = groupOrItem?.latestNotification?.type || groupOrItem?.type;
  return (
    META_MAP[type] || {
      label: "Update",
      category: "all",
      tone: "navy",
    }
  );
}
