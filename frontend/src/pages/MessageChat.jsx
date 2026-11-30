
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import "./messages.css";

function MessageChat() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { studentId } = useParams();

  const [student, setStudent] = useState(null);
  const [conversation, setConversation] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const loadChat = async () => {
    try {
      const response = await api.get(
        `/messages/admin/student/${studentId}/conversations`
      );

      setStudent(response.data.student);
      setConversation(response.data.conversation);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load this student's chat."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role !== "admin") {
      navigate("/messages", { replace: true });
      return;
    }

    loadChat();
  }, [studentId, user?.role]);

  const sendReply = async (event) => {
    event.preventDefault();

    const messageText = message.trim();

    if (!messageText || !conversation?._id || sending) return;

    try {
      setSending(true);
      setError("");

      await api.post(
        `/messages/admin/${conversation._id}/reply`,
        { message: messageText }
      );

      setMessage("");
      await loadChat();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to send your reply."
      );
    } finally {
      setSending(false);
    }
  };

  const deleteChat = async () => {
    if (!conversation?._id) return;

    const confirmed = window.confirm(
      "Remove this chat from your inbox? The student's chat history will not be deleted."
    );

    if (!confirmed) return;

    try {
      setDeleting(true);
      setError("");

      await api.delete(
        `/messages/admin/${conversation._id}`
      );

      navigate("/admin/messages");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to remove this chat."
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
        <div className="chat-loading">Loading chat...</div>
      </div>
    );
  }

  if (!conversation) {
    return (
      <div className="messages-page">
        <button
          type="button"
          className="chat-back-button"
          onClick={() => navigate("/admin/messages")}
        >
          ← Back to Student Inbox
        </button>

        <div className="chat-error">
          {error || "This conversation could not be found."}
        </div>
      </div>
    );
  }

  return (
    <div className="messages-page">
      <div className="message-chat-page-heading">
        <button
          type="button"
          className="chat-back-button"
          onClick={() => navigate("/admin/messages")}
        >
          ← Back to Student Inbox
        </button>

        <span className="messages-eyebrow">
          ADMIN SUPPORT
        </span>

        <h1>Student Conversation</h1>
        <p>Continue your support conversation with this student.</p>
      </div>

      {error && <div className="chat-error">{error}</div>}

      <section className="support-chat full-page-support-chat">
        <div className="support-chat-header">
          <div className="support-avatar support-header-avatar">
            {(student?.name || "S")
              .charAt(0)
              .toUpperCase()}
          </div>

          <div className="support-header-info">
            <h2>{student?.name || "Student"}</h2>
            <span>{student?.email || "Student Support Chat"}</span>
          </div>

          <button
            type="button"
            className="support-delete-button"
            onClick={deleteChat}
            disabled={deleting}
          >
            {deleting ? "Removing..." : "Delete chat"}
          </button>
        </div>

        <div className="support-messages">
          {conversation.messages?.length ? (
            conversation.messages.map((item) => {
              const isMine = item.senderRole === "admin";

              return (
                <div
                  key={item._id}
                  className={`support-message-row ${
                    isMine ? "sent" : "received"
                  }`}
                >
                  <div className="support-message">
                    <span className="support-message-sender">
                      {isMine ? "You" : student?.name || "Student"}
                    </span>

                    <p>{item.body}</p>

                    <small>{formatDate(item.createdAt)}</small>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="support-no-selection">
              <h2>No messages yet</h2>
              <p>Send a message to start the conversation.</p>
            </div>
          )}
        </div>

        <form
          className="support-reply-form"
          onSubmit={sendReply}
        >
          <textarea
            placeholder="Type your reply..."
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

export default MessageChat;