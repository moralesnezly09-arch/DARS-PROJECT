import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useChatViewport } from "../utils/useChatViewport";
import UserAvatar from "../components/UserAvatar";
import { SendIcon, TrashIcon } from "../components/Icons";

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
  const bottomRef = useRef(null);
  const messagesAreaRef = useRef(null);
  const chatMessages = conversation?.messages || [];
  const scrollToBottom = useChatViewport(
    bottomRef,
    messagesAreaRef,
    chatMessages.length,
    loading
  );

  const loadChat = async () => {
    try {
      setError("");
      const response = await api.get(
        `/messages/admin/student/${studentId}/conversations`
      );
      setStudent(response.data.student);
      setConversation(response.data.conversation);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load this student's chat."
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
    setLoading(true);
    loadChat();
  }, [studentId, user?.role]);

  const sendReply = async (event) => {
    event.preventDefault();
    const messageText = message.trim();
    if (!messageText || !conversation?._id || sending) return;

    try {
      setSending(true);
      setError("");
      await api.post(`/messages/admin/${conversation._id}/reply`, {
        message: messageText,
      });
      setMessage("");
      await loadChat();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to send your reply.");
    } finally {
      setSending(false);
    }
  };

  const deleteChat = async () => {
    if (!conversation?._id) return;
    if (
      !window.confirm(
        "Remove this chat from your admin inbox? The student's chat history will remain intact."
      )
    ) {
      return;
    }

    try {
      setDeleting(true);
      await api.delete(`/messages/admin/${conversation._id}`);
      navigate("/admin/messages");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to remove this chat.");
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="page-stack chat-page-stack">
        <div>
          <button
            type="button"
            className="btn-link"
            onClick={() => navigate("/admin/messages")}
          >
            ← Back to Student Inbox
          </button>
        </div>
        <div className="panel">
          <p className="field-hint">Loading student conversation...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-stack chat-page-stack">
      <div>
        <button
          type="button"
          className="btn-link"
          onClick={() => navigate("/admin/messages")}
        >
          ← Back to Student Inbox
        </button>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      {!conversation ? (
        <div className="empty-box">
          <h3>Conversation not found</h3>
          <p>This conversation may have been removed from your inbox.</p>
        </div>
      ) : (
        <section className="chat-card">
          <div className="chat-card-header">
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <UserAvatar
                name={student?.name || "Student"}
                profilePicture={student?.profilePicture}
                size={42}
                className="inbox-avatar"
              />
              <div>
                <strong>{student?.name || "Student"}</strong>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <span className="field-hint">{student?.email}</span>
                  <span className="badge badge-gold">
                    {conversation.subject || "DARS Support"}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-danger-outline btn-sm"
              onClick={deleteChat}
              disabled={deleting}
            >
              <TrashIcon size={15} />
              <span>{deleting ? "Removing..." : "Delete Chat"}</span>
            </button>
          </div>

          <div className="chat-messages-area" ref={messagesAreaRef}>
            {conversation.messages?.length ? (
              conversation.messages.map((item) => {
                const isMine = item.senderRole === "admin";
                return (
                  <div
                    key={item._id}
                    className={`chat-bubble-row ${isMine ? "is-mine" : ""}`}
                  >
                    <div className="chat-bubble">
                      <span className="chat-bubble-sender">
                        {isMine ? "You (Admin)" : student?.name || "Student"}
                      </span>
                      <p>{item.body}</p>
                      <small>{formatDate(item.createdAt)}</small>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="empty-box" style={{ margin: "auto" }}>
                <h3>No messages yet</h3>
                <p>Send a reply to start the conversation.</p>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form className="chat-compose" onSubmit={sendReply}>
            <textarea
              className="textarea"
              placeholder="Write your reply to this student..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onFocus={() => setTimeout(() => scrollToBottom("smooth"), 120)}
              maxLength={4000}
              rows={1}
              required
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={sending || !message.trim()}
            >
              <SendIcon size={16} />
              <span>{sending ? "Sending..." : "Reply"}</span>
            </button>
          </form>
        </section>
      )}
    </div>
  );
}

export default MessageChat;
