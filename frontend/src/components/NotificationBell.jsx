import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { BellIcon, CloseIcon, TrashIcon } from "./Icons";
import NotificationTypeIcon from "./NotificationTypeIcon";
import {
  formatNotifTime,
  getNotificationMeta,
  groupNotifications,
} from "../utils/notificationMeta";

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
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [open]);

  const markAllRead = async () => {
    try {
      await api.patch("/notifications/read-all");
      setNotifications((current) =>
        current.map((item) => ({ ...item, isRead: true }))
      );
      setUnreadCount(0);
    } catch (error) {
      console.error("Unable to update notifications:", error);
    }
  };

  const openNotification = async (group) => {
    const unreadItems = (group.items || []).filter((item) => !item.isRead);
    if (unreadItems.length > 0) {
      try {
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
      } catch (error) {
        console.error("Unable to update notifications:", error);
      }
    }

    setOpen(false);
    const link = group.latestNotification?.link;
    navigate(link && link.startsWith("/") ? link : "/");
  };

  const deleteGroup = async (group) => {
    const items = group.items || [];
    if (!items.length) return;

    try {
      setDeletingId(group.id);
      await Promise.all(
        items.map((item) => api.delete(`/notifications/${item._id}`))
      );
      const deletedIds = new Set(items.map((item) => item._id));
      setNotifications((current) =>
        current.filter((item) => !deletedIds.has(item._id))
      );
      const deletedUnread = items.filter((item) => !item.isRead).length;
      setUnreadCount((current) => Math.max(0, current - deletedUnread));
    } catch (error) {
      console.error("Unable to delete notification:", error);
      await loadNotifications();
    } finally {
      setDeletingId(null);
    }
  };

  const groupedNotifications = groupNotifications(notifications);

  return (
    <div className="notification-center">
      <button
        type="button"
        className={`icon-btn notification-bell ${
          unreadCount > 0 ? "has-unread" : ""
        } ${open ? "is-active" : ""}`}
        onClick={() => setOpen((current) => !current)}
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <BellIcon size={20} />
        {unreadCount > 0 && (
          <span className="notification-badge">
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
              className="notification-popover"
              role="dialog"
              aria-label="Notifications"
            >
              <div className="notification-popover-head">
                <div>
                  <strong>Notifications</strong>
                  <span>
                    {unreadCount === 0
                      ? "All caught up"
                      : `${unreadCount} unread`}
                  </span>
                </div>

                <div className="notification-popover-actions">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      className="btn-link"
                      onClick={markAllRead}
                    >
                      Mark all read
                    </button>
                  )}
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => setOpen(false)}
                    aria-label="Close notifications"
                  >
                    <CloseIcon size={16} />
                  </button>
                </div>
              </div>

              <div className="notification-popover-list">
                {loading ? (
                  <p className="popover-empty">Loading notifications...</p>
                ) : groupedNotifications.length === 0 ? (
                  <p className="popover-empty">No notifications yet.</p>
                ) : (
                  groupedNotifications.slice(0, 8).map((group) => {
                    const unreadItems = group.items.filter(
                      (item) => !item.isRead
                    ).length;
                    const isUnread = unreadItems > 0;
                    const latest = group.latestNotification;
                    const meta = getNotificationMeta(group);
                    const title =
                      group.type === "student_group"
                        ? group.student?.name || "Student"
                        : latest.title || "Notification";

                    return (
                      <div
                        key={group.id}
                        className={`popover-item ${isUnread ? "is-unread" : ""}`}
                      >
                        <button
                          type="button"
                          className="popover-item-main"
                          onClick={() => openNotification(group)}
                        >
                          <NotificationTypeIcon
                            type={
                              group.type === "student_group"
                                ? "new_message"
                                : latest.type
                            }
                            tone={meta.tone}
                            size={15}
                          />
                          <span className="popover-item-text">
                            <span className="popover-item-top">
                              <strong>{title}</strong>
                              {isUnread && (
                                <span className="notif-new-pill">NEW</span>
                              )}
                            </span>
                            <span className="popover-item-msg">{latest.message}</span>
                            <small className="popover-item-time">
                              <span className={`notif-mini-cat tone-${meta.tone}`}>
                                {meta.label}
                              </span>
                              {" · "}
                              {formatNotifTime(latest.createdAt)}
                            </small>
                          </span>
                        </button>

                        <button
                          type="button"
                          className="icon-btn icon-btn-subtle"
                          aria-label="Delete notification"
                          disabled={deletingId === group.id}
                          onClick={() => deleteGroup(group)}
                        >
                          <TrashIcon size={15} />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="notification-popover-foot">
                <Link
                  to="/notifications"
                  className="btn-link"
                  onClick={() => setOpen(false)}
                >
                  View all notifications →
                </Link>
              </div>
            </section>
          </>,
          document.body
        )}
    </div>
  );
}

export default NotificationBell;
