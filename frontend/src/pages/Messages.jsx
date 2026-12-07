import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import UserAvatar from "../components/UserAvatar";
import { MessagesIcon } from "../components/Icons";

function formatDate(date) {
  if (!date) return "";
  return new Date(date).toLocaleString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function Messages() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === "admin";

  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    const loadInbox = async () => {
      try {
        setLoading(true);
        setError("");
        const endpoint = isAdmin ? "/messages/admin/all" : "/messages/my";
        const response = await api.get(endpoint);
        if (mounted) {
          setConversations(Array.isArray(response.data) ? response.data : []);
        }
      } catch (err) {
        if (mounted) {
          setError("Unable to load messages.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadInbox();
    return () => {
      mounted = false;
    };
  }, [isAdmin]);

  if (loading) {
    return (
      <div className="panel">
        <p className="field-hint">Loading messages...</p>
      </div>
    );
  }

  if (isAdmin) {
    return (
      <div className="page-stack">
        <div className="page-header">
          <div>
            <span className="page-eyebrow">Admin Support</span>
            <h2>Student Messages</h2>
            <p className="page-subtitle">
              Conversations grouped by student. Select a student to open their dedicated chat.
            </p>
          </div>
          <span className="badge badge-maroon">
            {conversations.length} conversation{conversations.length === 1 ? "" : "s"}
          </span>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            <span>{error}</span>
          </div>
        )}

        <section className="panel" style={{ padding: 0, overflow: "hidden" }}>
          {conversations.length === 0 ? (
            <div className="empty-box" style={{ border: "none" }}>
              <h3>No student messages yet</h3>
              <p>Incoming student support inquiries will appear here.</p>
            </div>
          ) : (
            <div className="inbox-list">
              {conversations.map((item) => (
                <button
                  type="button"
                  key={item._id}
                  className="inbox-item"
                  onClick={() => navigate(`/admin/messages/${item._id}`)}
                >
                  <UserAvatar
                    name={item.student?.name || "Student"}
                    profilePicture={item.student?.profilePicture}
                    size={42}
                    className="inbox-avatar"
                  />

                  <div className="inbox-item-body">
                    <div className="inbox-item-top">
                      <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                        <strong>{item.student?.name || "Student"}</strong>
                        <span className="badge">{item.subject || "DARS Support"}</span>
                      </div>
                      <small className="field-hint">
                        {formatDate(item.lastMessageAt)}
                      </small>
                    </div>

                    <p className="inbox-item-preview">
                      {item.lastMessage?.body || "No messages yet"}
                    </p>
                  </div>

                  {item.unreadCount > 0 && (
                    <span className="badge badge-maroon">
                      {item.unreadCount} unread
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  const supportConversation = conversations[0] || null;
  const messagesList = supportConversation?.messages || [];
  const lastMessage = messagesList[messagesList.length - 1] || null;
  const unreadCount = messagesList.filter(
    (m) => m.senderRole === "admin" && !m.readByStudent
  ).length;

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">Student Support</span>
          <h2>Messages</h2>
          <p className="page-subtitle">
            Contact the DARS administrator regarding archived papers or your account.
          </p>
        </div>

        <Link to="/messages/chat" className="btn btn-primary">
          <MessagesIcon size={16} />
          <span>{supportConversation ? "Open Support Chat" : "Start Conversation"}</span>
        </Link>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <section className="panel" style={{ padding: 0, overflow: "hidden" }}>
        <div className="inbox-list">
          <Link to="/messages/chat" className="inbox-item">
            <div className="inbox-avatar">D</div>

            <div className="inbox-item-body">
              <div className="inbox-item-top">
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <strong>DARS Administrator</strong>
                  <span className="badge badge-gold">
                    {supportConversation?.subject || "DARS Support"}
                  </span>
                </div>
                {supportConversation?.lastMessageAt && (
                  <small className="field-hint">
                    {formatDate(supportConversation.lastMessageAt)}
                  </small>
                )}
              </div>

              <p className="inbox-item-preview">
                {lastMessage
                  ? `${lastMessage.senderRole === "student" ? "You: " : "Admin: "}${lastMessage.body}`
                  : "Tap to send a message to the DARS administrator."}
              </p>
            </div>

            {unreadCount > 0 ? (
              <span className="badge badge-maroon">{unreadCount} unread</span>
            ) : (
              <span className="btn-link">Open →</span>
            )}
          </Link>
        </div>
      </section>
    </div>
  );
}

export default Messages;
