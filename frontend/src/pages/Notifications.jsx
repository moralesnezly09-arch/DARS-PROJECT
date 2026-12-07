import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import Pagination, { usePagination } from "../components/Pagination";
import NotificationTypeIcon from "../components/NotificationTypeIcon";
import { TrashIcon } from "../components/Icons";
import {
  formatNotifTime,
  getNotificationMeta,
  groupNotifications,
} from "../utils/notificationMeta";

function isToday(dateValue) {
  if (!dateValue) return false;
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

function Notifications() {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [activeTab, setActiveTab] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [processingId, setProcessingId] = useState(null);

  const loadNotifications = useCallback(async () => {
    try {
      setError("");
      const response = await api.get("/notifications");
      const items = response.data.notifications || [];
      setNotifications(items);
      setUnreadCount(
        response.data.unreadCount ?? items.filter((item) => !item.isRead).length
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load notifications. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const groupedNotifications = useMemo(
    () => groupNotifications(notifications),
    [notifications]
  );

  const unreadGroups = useMemo(
    () =>
      groupedNotifications.filter((g) => g.items.some((item) => !item.isRead))
        .length,
    [groupedNotifications]
  );

  const readGroups = useMemo(
    () =>
      groupedNotifications.filter((g) => g.items.every((item) => item.isRead))
        .length,
    [groupedNotifications]
  );

  const filteredNotifications = useMemo(() => {
    return groupedNotifications.filter((g) => {
      const hasUnread = g.items.some((item) => !item.isRead);
      if (activeTab === "unread" && !hasUnread) return false;
      if (activeTab === "read" && hasUnread) return false;

      if (categoryFilter !== "all") {
        const meta = getNotificationMeta(g);
        if (meta.category !== categoryFilter) return false;
      }
      return true;
    });
  }, [activeTab, categoryFilter, groupedNotifications]);

  const {
    page,
    setPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems: paginatedNotifications,
  } = usePagination(
    filteredNotifications,
    10,
    `${activeTab}|${categoryFilter}`
  );

  const { todayList, earlierList } = useMemo(() => {
    const today = [];
    const earlier = [];
    paginatedNotifications.forEach((group) => {
      if (isToday(group.latestNotification?.createdAt)) {
        today.push(group);
      } else {
        earlier.push(group);
      }
    });
    return { todayList: today, earlierList: earlier };
  }, [paginatedNotifications]);

  const markAllRead = async () => {
    if (unreadCount === 0) return;
    try {
      setProcessingId("all-read");
      setError("");
      await api.patch("/notifications/read-all");
      setNotifications((current) =>
        current.map((item) => ({ ...item, isRead: true }))
      );
      setUnreadCount(0);
    } catch (err) {
      setError("Unable to mark notifications as read.");
    } finally {
      setProcessingId(null);
    }
  };

  const markGroupRead = async (group) => {
    const unreadItems = group.items.filter((item) => !item.isRead);
    if (!unreadItems.length) return;

    await Promise.all(
      unreadItems.map((item) => api.patch(`/notifications/${item._id}/read`))
    );
    const unreadIds = new Set(unreadItems.map((item) => item._id));
    setNotifications((current) =>
      current.map((item) =>
        unreadIds.has(item._id) ? { ...item, isRead: true } : item
      )
    );
    setUnreadCount((current) => Math.max(0, current - unreadItems.length));
  };

  const openNotification = async (group) => {
    try {
      await markGroupRead(group);
    } catch (err) {
      console.error("Mark read failed:", err);
    }
    const link = group.latestNotification?.link;
    navigate(link && link.startsWith("/") ? link : "/");
  };

  const deleteGroup = async (group) => {
    try {
      setProcessingId(group.id);
      setError("");
      await Promise.all(
        group.items.map((item) => api.delete(`/notifications/${item._id}`))
      );
      const deletedIds = new Set(group.items.map((item) => item._id));
      setNotifications((current) =>
        current.filter((item) => !deletedIds.has(item._id))
      );
      const deletedUnread = group.items.filter((item) => !item.isRead).length;
      setUnreadCount((current) => Math.max(0, current - deletedUnread));
    } catch (err) {
      setError("Unable to delete notification.");
      await loadNotifications();
    } finally {
      setProcessingId(null);
    }
  };

  const deleteAll = async () => {
    if (!notifications.length) return;
    if (!window.confirm("Clear all notifications?")) return;

    try {
      setProcessingId("delete-all");
      setError("");
      await api.delete("/notifications");
      setNotifications([]);
      setUnreadCount(0);
    } catch (err) {
      setError("Unable to clear notifications.");
      await loadNotifications();
    } finally {
      setProcessingId(null);
    }
  };

  const renderGroupRow = (group) => {
    const latest = group.latestNotification;
    const unreadItems = group.items.filter((i) => !i.isRead).length;
    const isUnread = unreadItems > 0;
    const meta = getNotificationMeta(group);
    const title =
      group.type === "student_group"
        ? group.student?.name || "Student Message"
        : latest.title || "Notification";

    return (
      <article
        key={group.id}
        className={`notif-row ${isUnread ? "is-unread" : ""}`}
      >
        <button
          type="button"
          className="notif-row-main"
          onClick={() => openNotification(group)}
        >
          <NotificationTypeIcon
            type={group.type === "student_group" ? "new_message" : latest.type}
            tone={meta.tone}
            size={18}
          />

          <div className="notif-row-content">
            <div className="notif-row-head">
              <strong className="notif-row-title">{title}</strong>
              {isUnread && <span className="notif-new-pill">NEW</span>}
              <span className={`notif-cat-badge tone-${meta.tone}`}>
                {meta.label}
              </span>
              <span className="notif-row-time">
                {formatNotifTime(latest.createdAt, true)}
              </span>
            </div>

            <p className="notif-row-message">{latest.message}</p>

            {group.type === "student_group" && group.items.length > 1 && (
              <span className="notif-row-sub">
                {group.items.length} messages in conversation
              </span>
            )}
          </div>
        </button>

        <div className="notif-row-actions">
          {isUnread && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => markGroupRead(group)}
            >
              Mark read
            </button>
          )}

          <button
            type="button"
            className="icon-btn icon-btn-subtle"
            aria-label={`Delete notification: ${title}`}
            disabled={processingId === group.id}
            onClick={() => deleteGroup(group)}
          >
            <TrashIcon size={16} />
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">Updates & Alerts</span>
          <h2>Notification Center</h2>
          <p className="page-subtitle">
            Stay on top of paper approvals, review notes, messages, and colloquium schedules.
          </p>
        </div>

        <div className="page-actions">
          {unreadCount > 0 && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={markAllRead}
              disabled={processingId === "all-read"}
            >
              {processingId === "all-read" ? "Updating..." : "Mark all as read"}
            </button>
          )}

          {notifications.length > 0 && (
            <button
              type="button"
              className="btn btn-danger-outline btn-sm"
              onClick={deleteAll}
              disabled={processingId === "delete-all"}
            >
              {processingId === "delete-all" ? "Clearing..." : "Clear all"}
            </button>
          )}
        </div>
      </div>

      {/* High-visibility Unread Spotlight */}
      {unreadCount > 0 && (
        <div className="notif-spotlight" role="status">
          <div className="notif-spotlight-left">
            <span className="notif-pulse-dot" aria-hidden="true" />
            <div>
              <strong>
                {unreadCount} Unread Notification{unreadCount === 1 ? "" : "s"}
              </strong>
              <span>
                Highlighted in blue below with a NEW badge so you can spot them immediately.
              </span>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setActiveTab("unread")}
          >
            Focus Unread ({unreadGroups})
          </button>
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="btn-link"
            onClick={loadNotifications}
          >
            Retry
          </button>
        </div>
      )}

      {/* Filter & Category Controls */}
      <section className="panel" style={{ padding: 0, overflow: "hidden" }}>
        <div className="notif-toolbar">
          <div className="tabs-bar" role="tablist" aria-label="Notification filters">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "all"}
              className={`tab-btn ${activeTab === "all" ? "is-active" : ""}`}
              onClick={() => setActiveTab("all")}
            >
              All ({groupedNotifications.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "unread"}
              className={`tab-btn ${activeTab === "unread" ? "is-active" : ""}`}
              onClick={() => setActiveTab("unread")}
            >
              Unread ({unreadGroups})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "read"}
              className={`tab-btn ${activeTab === "read" ? "is-active" : ""}`}
              onClick={() => setActiveTab("read")}
            >
              Read ({readGroups})
            </button>
          </div>

          <div className="notif-cat-filters">
            {[
              { key: "all", label: "All Types" },
              { key: "papers", label: "Papers" },
              { key: "messages", label: "Messages" },
              { key: "colloquium", label: "Colloquium" },
            ].map((cat) => (
              <button
                key={cat.key}
                type="button"
                className={`notif-cat-chip ${
                  categoryFilter === cat.key ? "is-active" : ""
                }`}
                onClick={() => setCategoryFilter(cat.key)}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div style={{ padding: 28, textAlign: "center" }}>
            <p className="field-hint">Loading notifications...</p>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="empty-box" style={{ border: "none" }}>
            <h3>
              {activeTab === "unread"
                ? "You're all caught up"
                : activeTab === "read"
                ? "No read notifications"
                : "No notifications match this filter"}
            </h3>
            <p>
              {activeTab === "unread"
                ? "You have no unread notifications right now."
                : "New archive updates, review decisions, and replies will appear here."}
            </p>
          </div>
        ) : (
          <div>
            {todayList.length > 0 && (
              <div>
                <div className="notif-section-bar">Today</div>
                {todayList.map(renderGroupRow)}
              </div>
            )}

            {earlierList.length > 0 && (
              <div>
                <div className="notif-section-bar">Earlier</div>
                {earlierList.map(renderGroupRow)}
              </div>
            )}
          </div>
        )}
      </section>

      <Pagination
        page={page}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={pageSize}
        onPageChange={setPage}
        itemLabel="notifications"
      />
    </div>
  );
}

export default Notifications;
