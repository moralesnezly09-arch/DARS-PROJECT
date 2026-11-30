import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

function formatDate(date) {
  if (!date) return "";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) return "";

  const difference = Date.now() - value.getTime();
  const minutes = Math.floor(difference / 60000);
  const hours = Math.floor(difference / 3600000);
  const days = Math.floor(difference / 86400000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;

  return value.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year:
      value.getFullYear() !== new Date().getFullYear()
        ? "numeric"
        : undefined,
  });
}

function getGroupedNotifications(notifications) {
  const groups = new Map();

  notifications.forEach((notification) => {
    const student = notification.student;

    if (notification.type === "new_message" && student?._id) {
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

      groups.get(studentId).items.push(notification);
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

function getNotificationTitle(group) {
  const notification = group.latestNotification;

  if (group.type === "student_group") {
    return group.student?.name || "New message";
  }

  if (notification.type === "new_bookmark") {
    return "Research bookmarked";
  }

  if (notification.type === "related_research") {
    return "New related research available";
  }

  return notification.title || "Notification";
}

function getNotificationTypeLabel(group) {
  const notification = group.latestNotification;

  if (group.type === "student_group") return "Message";
  if (notification.type === "new_paper") return "New research";
  if (notification.type === "admin_reply") return "Admin reply";
  if (notification.type === "new_bookmark") return "Bookmark";
  if (notification.type === "related_research") return "Related research";

  return "Update";
}

function Notifications() {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [activeTab, setActiveTab] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [processingId, setProcessingId] = useState(null);

  const loadNotifications = async () => {
    try {
      setError("");

      const response = await api.get("/notifications");
      const items = response.data.notifications || [];

      setNotifications(items);
      setUnreadCount(
        response.data.unreadCount ??
          items.filter((item) => !item.isRead).length
      );
    } catch (err) {
      console.error("Unable to load notifications:", err);
      setError(
        err.response?.data?.message ||
          "Unable to load notifications. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const groupedNotifications = useMemo(
    () => getGroupedNotifications(notifications),
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    if (activeTab === "unread") {
      return groupedNotifications.filter((group) =>
        group.items.some((item) => !item.isRead)
      );
    }

    if (activeTab === "read") {
      return groupedNotifications.filter((group) =>
        group.items.every((item) => item.isRead)
      );
    }

    return groupedNotifications;
  }, [activeTab, groupedNotifications]);

  const unreadGroups = groupedNotifications.filter((group) =>
    group.items.some((item) => !item.isRead)
  ).length;

  const markAllRead = async () => {
    if (unreadCount === 0) return;

    try {
      setProcessingId("all-read");

      await api.patch("/notifications/read-all");

      setNotifications((current) =>
        current.map((item) => ({ ...item, isRead: true }))
      );

      setUnreadCount(0);
    } catch (err) {
      console.error("Unable to mark notifications as read:", err);
      setError("Unable to update notifications. Please try again.");
    } finally {
      setProcessingId(null);
    }
  };

  const markGroupRead = async (group) => {
    const unreadItems = group.items.filter((item) => !item.isRead);

    if (!unreadItems.length) return;

    await Promise.all(
      unreadItems.map((item) =>
        api.patch(`/notifications/${item._id}/read`)
      )
    );

    const unreadIds = new Set(unreadItems.map((item) => item._id));

    setNotifications((current) =>
      current.map((item) =>
        unreadIds.has(item._id) ? { ...item, isRead: true } : item
      )
    );

    setUnreadCount((current) =>
      Math.max(0, current - unreadItems.length)
    );
  };

  const openNotification = async (group) => {
    try {
      await markGroupRead(group);
    } catch (err) {
      console.error("Unable to mark notification as read:", err);
    }

    const notification = group.latestNotification;
    const destination =
      notification?.link?.startsWith("/") ? notification.link : "/";

    navigate(destination);
  };

  const deleteGroup = async (group) => {
    try {
      setProcessingId(group.id);

      await Promise.all(
        group.items.map((item) =>
          api.delete(`/notifications/${item._id}`)
        )
      );

      const deletedIds = new Set(
        group.items.map((item) => item._id)
      );

      setNotifications((current) =>
        current.filter((item) => !deletedIds.has(item._id))
      );

      const deletedUnread = group.items.filter(
        (item) => !item.isRead
      ).length;

      setUnreadCount((current) =>
        Math.max(0, current - deletedUnread)
      );
    } catch (err) {
      console.error("Unable to delete notification:", err);
      setError("Unable to delete this notification. Please try again.");
      await loadNotifications();
    } finally {
      setProcessingId(null);
    }
  };

  const deleteAll = async () => {
    if (!notifications.length) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete all notifications?"
    );

    if (!confirmed) return;

    try {
      setProcessingId("delete-all");

      await api.delete("/notifications");

      setNotifications([]);
      setUnreadCount(0);
    } catch (err) {
      console.error("Unable to delete notifications:", err);
      setError("Unable to clear notifications. Please try again.");
      await loadNotifications();
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <main className="page notifications-page">
      <div className="notifications-heading">
        <div>
          <span className="eyebrow-plain">Your updates</span>
          <h2>Notifications</h2>
          <p className="page-subtitle">
            Stay updated with messages and activities in the research archive.
          </p>
        </div>

        <div className="notifications-heading-count">
          <span className="notifications-count-number">
            {unreadCount}
          </span>
          <span>Unread</span>
        </div>
      </div>

      {error && (
        <div className="notifications-error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={loadNotifications}>
            Try again
          </button>
        </div>
      )}

      <section className="notifications-panel">
        <div className="notifications-toolbar">
          <div className="notifications-tabs" role="tablist" aria-label="Notification filters">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "all"}
              className={activeTab === "all" ? "active" : ""}
              onClick={() => setActiveTab("all")}
            >
              All
              <span>{groupedNotifications.length}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "unread"}
              className={activeTab === "unread" ? "active" : ""}
              onClick={() => setActiveTab("unread")}
            >
              Unread
              <span>{unreadGroups}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "read"}
              className={activeTab === "read" ? "active" : ""}
              onClick={() => setActiveTab("read")}
            >
              Read
            </button>
          </div>

          <div className="notifications-actions">
            {unreadCount > 0 && (
              <button
                type="button"
                className="notifications-mark-read"
                onClick={markAllRead}
                disabled={processingId === "all-read"}
              >
                {processingId === "all-read"
                  ? "Updating..."
                  : "Mark all as read"}
              </button>
            )}

            {notifications.length > 0 && (
              <button
                type="button"
                className="notifications-clear"
                onClick={deleteAll}
                disabled={processingId === "delete-all"}
              >
                {processingId === "delete-all"
                  ? "Clearing..."
                  : "Clear all"}
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="notifications-state">
            <span className="notifications-spinner" />
            <strong>Loading notifications</strong>
            <p>Please wait while we get your latest updates.</p>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="notifications-state">
            <div className="notifications-empty-icon">
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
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

            <strong>
              {activeTab === "unread"
                ? "You're all caught up!"
                : activeTab === "read"
                  ? "No read notifications yet"
                  : "No notifications yet"}
            </strong>

            <p>
              {activeTab === "unread"
                ? "You don't have any unread updates right now."
                : "New updates will appear here when they're available."}
            </p>
          </div>
        ) : (
          <div className="notifications-list">
            {filteredNotifications.map((group) => {
              const latest = group.latestNotification;
              const groupUnread = group.items.filter(
                (item) => !item.isRead
              ).length;
              const isUnread = groupUnread > 0;
              const isBusy = processingId === group.id;
              const title = getNotificationTitle(group);

              return (
                <article
                  className={`notifications-card ${isUnread ? "is-unread" : ""}`}
                  key={group.id}
                >
                  <button
                    type="button"
                    className="notifications-card-main"
                    onClick={() => openNotification(group)}
                  >
                    <span className={`notifications-type-icon ${
                      group.type === "student_group"
                        ? "message"
                        : latest.type === "new_paper"
                          ? "research"
                          : "general"
                    }`}>
                      {group.type === "student_group" ? (
                        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path
                            d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-5 4v-4.5A2.5 2.5 0 0 1 4 13V5.5Z"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinejoin="round"
                          />
                          <path
                            d="M8 8h8M8 11.5h5"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                          />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path
                            d="M5 19V5m0 14h14M8 15l3-4 3 2 4-6"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </span>

                    <span className="notifications-card-content">
                      <span className="notifications-card-topline">
                        <strong>{title}</strong>
                        {isUnread && <span className="notifications-unread-dot" />}
                      </span>

                      <span className="notifications-card-message">
                        {latest.message || "You have a new update."}
                      </span>

                      {group.type === "student_group" && (
                        <span className="notifications-message-count">
                          {groupUnread > 0
                            ? `${groupUnread} unread ${
                                groupUnread === 1 ? "message" : "messages"
                              }`
                            : `${group.items.length} ${
                                group.items.length === 1 ? "message" : "messages"
                              }`}
                        </span>
                      )}

                      {latest.type === "related_research" &&
                        latest.paper?.title && (
                          <span className="notifications-related-paper">
                            Research: {latest.paper.title}
                          </span>
                        )}

                      <span className="notifications-card-meta">
                        <span>{getNotificationTypeLabel(group)}</span>
                        <span className="notifications-meta-dot">·</span>
                        <time dateTime={latest.createdAt}>
                          {formatDate(latest.createdAt)}
                        </time>
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    className="notifications-delete"
                    aria-label={`Delete notification from ${title}`}
                    title="Delete notification"
                    disabled={isBusy}
                    onClick={() => deleteGroup(group)}
                  >
                    {isBusy ? "…" : "×"}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default Notifications;