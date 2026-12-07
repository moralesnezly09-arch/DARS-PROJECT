import { useEffect, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { EditIcon } from "./Icons";

function renderBody(text) {
  if (!text) {
    return <p>No content has been added yet.</p>;
  }

  return text
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block, index) => {
      const isHeading =
        !block.includes("\n") &&
        block.length <= 60 &&
        !block.endsWith(".");

      return isHeading ? (
        <h3 key={index}>{block}</h3>
      ) : (
        <p key={index}>{block}</p>
      );
    });
}

function EditableContentPage({ contentKey, eyebrow, title, subtitle }) {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [body, setBody] = useState("");
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchContent = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await api.get(`/content/${contentKey}`);
        setBody(response.data.body || "");
      } catch (err) {
        setError("Failed to load this page. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchContent();
  }, [contentKey]);

  const handleSave = async () => {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await api.put(`/content/${contentKey}`, { body: draft });
      setBody(response.data.content.body);
      setEditing(false);
      setMessage("Changes saved successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not save your changes."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="panel">
        <p className="field-hint">Loading content...</p>
      </div>
    );
  }

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">{eyebrow}</span>
          <h2>{title}</h2>
          {subtitle && <p className="page-subtitle">{subtitle}</p>}
        </div>

        {isAdmin && !editing && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setDraft(body);
              setMessage("");
              setError("");
              setEditing(true);
            }}
          >
            <EditIcon size={15} />
            <span>Edit Page</span>
          </button>
        )}
      </div>

      {message && (
        <div className="alert alert-success" role="status">
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <section className="panel">
        {editing ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div className="field">
              <label htmlFor="content-editor">Page Content</label>
              <textarea
                id="content-editor"
                className="textarea"
                rows={16}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
              <p className="field-hint">
                Separate sections with a blank line. Short lines without a period become headings.
              </p>
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleSave}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setEditing(false)}
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="content-body">{renderBody(body)}</div>
        )}
      </section>
    </div>
  );
}

export default EditableContentPage;
