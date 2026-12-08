import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useChatViewport } from "../utils/useChatViewport";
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

function StudentChat() {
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

  const loadConversation = async () => {
    try {
      setError("");
      const listRes = await api.get("/messages/my");
      const list = Array.isArray(listRes.data) ? listRes.data : [];
      if (list.length > 0) {
        const detailRes = await api.get(`/messages/${list[0]._id}`);
        setConversation(detailRes.data);
      } else {
        setConversation(null);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load conversation.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConversation();
  }, []);

  const handleSend = async (event) => {
    event.preventDefault();
    const body = message.trim();
    if (!body || sending) return;

    try {
      setSending(true);
      setError("");

      if (conversation?._id) {
        await api.post(`/messages/${conversation._id}/reply`, { message: body });
      } else {
        await api.post("/messages", { message: body });
      }

      setMessage("");
      await loadConversation();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to send your message.");
    } finally {
      setSending(false);
    }
  };

  const handleDeleteChat = async () => {
    if (!conversation?._id) return;
    if (
      !window.confirm(
        "Remove this chat from your inbox? Administrator records will not be deleted."
      )
    ) {
      return;
    }

    try {
      setDeleting(true);
      await api.delete(`/messages/${conversation._id}`);
      setConversation(null);
      setMessage("");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to remove conversation.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page-stack chat-page-stack">
      <div>
        <Link to="/messages" className="btn-link">
          ← Back to Messages Inbox
        </Link>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <section className="chat-card">
        <div className="chat-card-header">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div className="inbox-avatar">D</div>
            <div>
              <strong>DARS Administrator</strong>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span className="field-hint">
                  {conversation?.subject || "DARS Support"}
                </span>
              </div>
            </div>
          </div>

          {conversation && (
            <button
              type="button"
              className="btn btn-danger-outline btn-sm"
              onClick={handleDeleteChat}
              disabled={deleting}
            >
              <TrashIcon size={15} />
              <span>{deleting ? "Removing..." : "Clear Chat"}</span>
            </button>
          )}
        </div>

        <div className="chat-messages-area" ref={messagesAreaRef}>
          {loading ? (
            <p className="field-hint">Loading conversation...</p>
          ) : chatMessages.length === 0 ? (
            <div className="empty-box" style={{ margin: "auto" }}>
              <h3>Start a Support Conversation</h3>
              <p>
                Ask a question about research papers, citations, or your student account.
              </p>
            </div>
          ) : (
            chatMessages.map((item) => {
              const isMine = item.senderRole === "student";
              return (
                <div
                  key={item._id}
                  className={`chat-bubble-row ${isMine ? "is-mine" : ""}`}
                >
                  <div className="chat-bubble">
                    <span className="chat-bubble-sender">
                      {isMine ? "You" : "DARS Administrator"}
                    </span>
                    <p>{item.body}</p>
                    <small>{formatDate(item.createdAt)}</small>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        <form className="chat-compose" onSubmit={handleSend}>
          <textarea
            className="textarea"
            placeholder="Write a message to DARS support..."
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
            <span>{sending ? "Sending..." : "Send"}</span>
          </button>
        </form>
      </section>
    </div>
  );
}

export default StudentChat;
