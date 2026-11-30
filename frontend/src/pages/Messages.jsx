
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import "./messages.css";

function Messages() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === "admin";

  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] =
    useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const loadConversations = async () => {
    try {
      const endpoint = isAdmin
        ? "/messages/admin/all"
        : "/messages/my";

      const response = await api.get(endpoint);
      const data = response.data || [];

      setConversations(data);
      return data;
    } catch (err) {
      setError("Unable to load messages.");
      return [];
    } finally {
      setLoading(false);
    }
  };

  const openStudentConversation = (studentId) => {
    navigate(`/admin/messages/${studentId}`);
  };

  const loadStudentChat = async (id) => {
    try {
      const response = await api.get(`/messages/${id}`);
      setSelectedConversation(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to open your conversation."
      );
    }
  };

  useEffect(() => {
    const initialize = async () => {
      const data = await loadConversations();

      if (!isAdmin && data.length > 0) {
        await loadStudentChat(data[0]._id);
      }
    };

    initialize();
  }, [isAdmin]);

  const sendStudentMessage = async (event) => {
    event.preventDefault();

    const messageText = message.trim();

    if (!messageText || sending) return;

    try {
      setSending(true);
      setError("");

      if (selectedConversation?._id) {
        await api.post(
          `/messages/${selectedConversation._id}/reply`,
          { message: messageText }
        );
      } else {
        await api.post("/messages", {
          message: messageText,
        });
      }

      setMessage("");

      const updated = await loadConversations();

      if (updated.length > 0) {
        await loadStudentChat(updated[0]._id);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to send your message."
      );
    } finally {
      setSending(false);
    }
  };

  const deleteStudentChat = async () => {
    if (!selectedConversation?._id) return;

    const confirmed = window.confirm(
      "Remove this chat from your inbox? The administrator's chat history will not be deleted."
    );

    if (!confirmed) return;

    try {
      setDeleting(true);
      setError("");

      await api.delete(
        `/messages/${selectedConversation._id}`
      );

      setSelectedConversation(null);
      setMessage("");
      await loadConversations();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to remove this conversation."
      );
    } finally {
      setDeleting(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleString([], {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="messages-page">
        <div className="chat-loading">Loading messages...</div>
      </div>
    );
  }

  // ADMIN INBOX PAGE
  if (isAdmin) {
    return (
      <div className="messages-page">
        <div className="messages-heading">
          <div>
            <span className="messages-eyebrow">
              ADMIN SUPPORT
            </span>

            <h1>Student Messages</h1>

            <p>
              View and respond to support messages from students.
            </p>
          </div>
        </div>

        {error && <div className="chat-error">{error}</div>}

        <div className="admin-inbox-page">
          <div className="admin-inbox-heading">
            <div>
              <h2>Student Inbox</h2>
              <p>
                Select a student to open your support conversation.
              </p>
            </div>

            <span className="admin-inbox-count">
              {conversations.length} student
              {conversations.length !== 1 ? "s" : ""}
            </span>
          </div>

          {conversations.length === 0 ? (
            <div className="support-list-empty">
              No student messages yet.
            </div>
          ) : (
            <div className="admin-inbox-list">
              {conversations.map((item) => (
                <button
                  type="button"
                  key={item._id}
                  className="admin-inbox-item"
                  onClick={() =>
                    openStudentConversation(item._id)
                  }
                >
                  <div className="support-avatar">
                    {(item.student?.name || "S")
                      .charAt(0)
                      .toUpperCase()}
                  </div>

                  <div className="admin-inbox-item-info">
                    <strong>
                      {item.student?.name || "Student"}
                    </strong>

                    <span>
                      {item.lastMessage?.body ||
                        "No messages yet"}
                    </span>

                    <small>
                      {formatDate(item.lastMessageAt)}
                    </small>
                  </div>

                  {item.unreadCount > 0 && (
                    <span className="support-unread">
                      {item.unreadCount}
                    </span>
                  )}

                  <span className="admin-inbox-arrow">›</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // STUDENT CHAT PAGE
  const chatMessages = selectedConversation?.messages || [];

  return (
    <div className="messages-page">
      <div className="messages-heading">
        <div>
          <span className="messages-eyebrow">
            STUDENT SUPPORT
          </span>

          <h1>Messages</h1>

          <p>
            Chat with the DARS administrator for assistance.
          </p>
        </div>
      </div>

      {error && <div className="chat-error">{error}</div>}

      <section className="support-chat student-chat">
        <div className="support-chat-header">
          <div className="support-avatar support-header-avatar">
            D
          </div>

          <div className="support-header-info">
            <h2>DARS Administrator</h2>
            <span>DARS Student Assistance</span>
          </div>

          {selectedConversation && (
            <button
              type="button"
              className="support-delete-button"
              onClick={deleteStudentChat}
              disabled={deleting}
            >
              {deleting ? "Removing..." : "Delete chat"}
            </button>
          )}
        </div>

        <div className="support-messages">
          {chatMessages.length === 0 ? (
            <div className="support-no-selection">
              <div className="support-welcome-icon">✉</div>
              <h2>How can we help you?</h2>
              <p>
                Send a message to the DARS administrator.
                We're happy to assist you.
              </p>
            </div>
          ) : (
            chatMessages.map((item) => {
              const isMine = item.senderRole === "student";

              return (
                <div
                  key={item._id}
                  className={`support-message-row ${
                    isMine ? "sent" : "received"
                  }`}
                >
                  <div className="support-message">
                    <span className="support-message-sender">
                      {isMine ? "You" : "DARS Administrator"}
                    </span>

                    <p>{item.body}</p>

                    <small>{formatDate(item.createdAt)}</small>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <form
          className="support-reply-form"
          onSubmit={sendStudentMessage}
        >
          <textarea
            placeholder="Type your message..."
            value={message}
            onChange={(event) =>
              setMessage(event.target.value)
            }
            maxLength={4000}
            rows={1}
            required
          />

          <button
            type="submit"
            disabled={sending || !message.trim()}
          >
            {sending ? "Sending..." : "Send"}
            <span>➤</span>
          </button>
        </form>
      </section>
    </div>
  );
}

export default Messages;