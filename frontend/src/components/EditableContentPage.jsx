
import { useEffect, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

// Display saved content as headings and paragraphs.
function renderBody(text) {
  if (!text) {
    return (
      <p className="content-paragraph">
        No content has been added yet.
      </p>
    );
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
        <h3 className="content-heading" key={index}>
          {block}
        </h3>
      ) : (
        <p className="content-paragraph" key={index}>
          {block}
        </p>
      );
    });
}

function EditableContentPage({
  contentKey,
  eyebrow,
  title,
  subtitle,
  pageClassName = "",
}) {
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
        console.error("Fetch content error:", err);
        setError("Failed to load this page. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchContent();
  }, [contentKey]);

  const startEditing = () => {
    setDraft(body);
    setMessage("");
    setError("");
    setEditing(true);
  };

  const cancelEditing = () => {
    setDraft(body);
    setEditing(false);
    setError("");
    setMessage("");
  };

  const handleSave = async () => {
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await api.put(`/content/${contentKey}`, {
        body: draft,
      });

      setBody(response.data.content.body);
      setEditing(false);
      setMessage("Changes saved successfully. Everyone can now see the updated content.");
    } catch (err) {
      console.error("Save content error:", err);

      setError(
        err.response?.data?.message ||
          "Could not save your changes. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className={`page editable-content-page ${pageClassName}`}>
        <p className="hint-text">Loading page content...</p>
      </div>
    );
  }

  return (
    <div className={`page editable-content-page ${pageClassName}`}>
      {/* PAGE HEADER */}
      <div className="page-heading editable-page-heading">
        <span className="eyebrow-plain">{eyebrow}</span>

        <h2>{title}</h2>

        {subtitle && (
          <p className="page-subtitle">{subtitle}</p>
        )}
      </div>

      {/* ADMIN TOOLBAR */}
      {isAdmin && !editing && (
        <div className="content-toolbar">
          <button
            type="button"
            className="content-edit"
            onClick={startEditing}
          >
            Edit this page
          </button>
        </div>
      )}

      {/* NOTIFICATIONS */}
      {message && (
        <p className="success-message" role="status">
          {message}
        </p>
      )}

      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}

      {/* MAIN CONTENT */}
      <section className="panel editable-content-panel">
        {editing ? (
          <div className="content-edit-wrapper">
            <div className="content-edit-intro">
              <span className="content-section-label">
                PAGE EDITOR
              </span>

              <h3>Edit {title}</h3>

              <p>
                Update the information below. Your changes will be
                displayed to everyone after saving.
              </p>
            </div>

            <textarea
              className="content-editor"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={18}
              placeholder="Enter page content here..."
            />

            <p className="field-hint">
              Tip: Put a blank line between sections. A short line
              without a period at the end will appear as a heading.
            </p>

            <div className="form-actions">
              <button
                type="button"
                className="content-save"
                onClick={handleSave}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save changes"}
              </button>

              <button
                type="button"
                className="button-secondary"
                onClick={cancelEditing}
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="editable-content-body">
            {renderBody(body)}
          </div>
        )}
      </section>
    </div>
  );
}

export default EditableContentPage;