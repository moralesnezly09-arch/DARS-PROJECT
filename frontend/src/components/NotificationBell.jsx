import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../api/axios";

function formatDate(date) {
  if (!date) return "";

  const notificationDate = new Date(date);

  if (Number.isNaN(notificationDate.getTime())) return "";

  const difference = Date.now() - notificationDate.getTime();
  const minutes = Math.floor(difference / 60000);
  const hours = Math.floor(difference / 3600000);
  const days = Math.floor(difference / 86400000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;

  return notificationDate.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year:
      notificationDate.getFullYear() !== new Date().getFullYear()
        ? "numeric"
        : undefined,
  });
}

function getGroupedNotifications(notifications) {
  const groups = new Map();

  notifications.forEach((notification) => {
    const student = notification.student;

    if (
      notification.type === "new_message" &&
      student?._id
    ) {
      const studentId = student._id.toString();

      if (!groups.has(studentId)) {
        groups.set(studentId, {
          id: `student-${studentId}`,
          type: "student_group",
          student,
          items: [],
          latestNotification: notification,
        });
      }

      const group = groups.get(studentId);
      group.items.push(notification);

      return;
    }

    groups.set(`notification-${notification._id}`, {
      id: `notification-${notification._id}`,
      type: "single",
      notification,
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

function NotificationBell() {
  const navigate = useNavigate();
  const location = useLocation();

  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  const loadNotifications = async () => {
    try {
      const response = await api.get("/notifications");
      const items = response.data.notifications || [];

      setNotifications(items);

      setUnreadCount(
        response.data.unreadCount ??
          items.filter((item) => !item.isRead).length
      );
    } catch (error) {
      console.error("Unable to load notifications:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();

    const interval = window.setInterval(loadNotifications, 30000);

    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const markAllRead = async () => {
    try {
      await api.patch("/notifications/read-all");

      setNotifications((current) =>
        current.map((item) => ({
          ...item,
          isRead: true,
        }))
      );

      setUnreadCount(0);
    } catch (error) {
      console.error("Unable to update notifications:", error);
    }
  };

  const openNotification = async (group) => {
    const groupItems = group.items || [];
    const unreadItems = groupItems.filter((item) => !item.isRead);

    if (unreadItems.length > 0) {
      try {
        await Promise.all(
          unreadItems.map((item) =>
            api.patch(`/notifications/${item._id}/read`)
          )
        );

        const unreadIds = new Set(
          unreadItems.map((item) => item._id)
        );

        setNotifications((current) =>
          current.map((item) =>
            unreadIds.has(item._id)
              ? { ...item, isRead: true }
              : item
          )
        );

        setUnreadCount((current) =>
          Math.max(0, current - unreadItems.length)
        );
      } catch (error) {
        console.error("Unable to update notifications:", error);
      }
    }

    setOpen(false);

    const notification = group.latestNotification;

    const destination =
      notification?.link && notification.link.startsWith("/")
        ? notification.link
        : "/";

    navigate(destination);
  };

  const deleteGroup = async (group) => {
    const items = group.items || [];

    if (!items.length) return;

    const groupId = group.id;

    try {
      setDeletingId(groupId);

      await Promise.all(
        items.map((item) =>
          api.delete(`/notifications/${item._id}`)
        )
      );

      const deletedIds = new Set(items.map((item) => item._id));

      setNotifications((current) =>
        current.filter((item) => !deletedIds.has(item._id))
      );

      const deletedUnread = items.filter(
        (item) => !item.isRead
      ).length;

      setUnreadCount((current) =>
        Math.max(0, current - deletedUnread)
      );
    } catch (error) {
      console.error("Unable to delete notifications:", error);

      await loadNotifications();
    } finally {
      setDeletingId(null);
    }
  };

  const deleteAll = async () => {
    if (!notifications.length) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete all notifications?"
    );

    if (!confirmed) return;

    try {
      setDeletingId("all");

      await api.delete("/notifications");

      setNotifications([]);
      setUnreadCount(0);
    } catch (error) {
      console.error("Unable to delete notifications:", error);

      await loadNotifications();
    } finally {
      setDeletingId(null);
    }
  };

  const groupedNotifications = getGroupedNotifications(notifications);

  return (
    <div className="notification-center">
      <button
        type="button"
        className={`notification-bell ${
          open ? "notification-bell-active" : ""
        }`}
        onClick={() => setOpen((current) => !current)}
        aria-label={`Notifications${
          unreadCount ? `, ${unreadCount} unread` : ""
        }`}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <svg
          viewBox="0 0 24 24"
          width="23"
          height="23"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M10 21h4"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>

        {unreadCount > 0 && (
          <span className="notification-count">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open &&
        createPortal(
          <>
            <button
              type="button"
              className="notification-backdrop"
              aria-label="Close notifications"
              onClick={() => setOpen(false)}
            />

            <section
              className="notification-dropdown"
              role="dialog"
              aria-label="Notifications"
            >
              <div className="notification-dropdown-header">
                <div>
                  <strong>Notifications</strong>
                  <span>
                    {unreadCount === 1
                      ? "1 unread notification"
                      : `${unreadCount} unread notifications`}
                  </span>
                </div>

                <div className="notification-header-actions">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      className="notification-mark-all"
                      onClick={markAllRead}
                    >
                      Mark all as read
                    </button>
                  )}

                  {notifications.length > 0 && (
                    <button
                      type="button"
                      className="notification-clear-all"
                      onClick={deleteAll}
                      disabled={deletingId === "all"}
                    >
                      {deletingId === "all" ? "Clearing..." : "Clear all"}
                    </button>
                  )}
                </div>
              </div>

              <div className="notification-items">
                {loading ? (
                  <div className="notification-empty">
                    <span>Loading notifications...</span>
                  </div>
                ) : groupedNotifications.length === 0 ? (
                  <div className="notification-empty">
                    <div className="notification-empty-icon">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Z"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M10 21h4"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>

                    <strong>You're all caught up!</strong>
                    <span>New updates will appear here.</span>
                  </div>
                ) : (
                  groupedNotifications.map((group) => {
                    const groupUnreadCount = group.items.filter(
                      (item) => !item.isRead
                    ).length;

                    const isUnread = groupUnreadCount > 0;
                    const isStudentGroup =
                      group.type === "student_group";

                    const latestNotification =
                      group.latestNotification;

                    let notificationTitle = latestNotification.title;

                    if (isStudentGroup) {
                      notificationTitle =
                        group.student.name || "Student";
                    } else if (
                      latestNotification.type === "new_bookmark"
                    ) {
                      notificationTitle = "Research bookmarked";
                    } else if (
                      latestNotification.type === "related_research"
                    ) {
                      notificationTitle =
                        "New related research available";
                    }

                    return (
                      <div
                        key={group.id}
                        className={`notification-item ${
                          isUnread ? "unread" : ""
                        }`}
                      >
                        <button
                          type="button"
                          className="notification-item-main"
                          onClick={() => openNotification(group)}
                        >
                          <span className="notification-item-indicator">
                            {isUnread && (
                              <span className="notification-item-dot" />
                            )}
                          </span>

                          <span className="notification-item-content">
                            <strong>{notificationTitle}</strong>

                            <span>
                              {latestNotification.message}
                            </span>

                            {isStudentGroup && (
                              <span>
                                {groupUnreadCount > 0
                                  ? `${groupUnreadCount} unread ${
                                      groupUnreadCount === 1
                                        ? "message"
                                        : "messages"
                                    }`
                                  : `${group.items.length} ${
                                      group.items.length === 1
                                        ? "message"
                                        : "messages"
                                    }`}
                              </span>
                            )}

                            {latestNotification.type ===
                              "related_research" &&
                              latestNotification.paper?.title && (
                                <span>
                                  Research:{" "}
                                  {latestNotification.paper.title}
                                </span>
                              )}

                            <small>
                              {formatDate(
                                latestNotification.createdAt
                              )}
                            </small>
                          </span>
                        </button>

                        <button
                          type="button"
                          className="notification-delete"
                          aria-label="Delete notification"
                          title="Delete notification"
                          disabled={deletingId === group.id}
                          onClick={() => deleteGroup(group)}
                        >
                          {deletingId === group.id
                            ? "..."
                            : "×"}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          </>,
          document.body
        )}
    </div>
  );
}

export default NotificationBell;