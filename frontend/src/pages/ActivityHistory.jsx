import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { HistoryIcon } from "../components/Icons";

function formatDateTime(date) {
  if (!date) return "Date unavailable";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "Date unavailable";
  return parsed.toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function ActivityHistory() {
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchActivities = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await api.get("/papers/recently-viewed");
      setPapers(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load your activity history."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActivities();
  }, []);

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">Reading Log</span>
          <h2>Activity History</h2>
          <p className="page-subtitle">
            Recently viewed BSIT and BSIS research papers from your reading sessions.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={fetchActivities}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="panel">
          <p className="field-hint">Loading reading history...</p>
        </div>
      ) : papers.length === 0 ? (
        <div className="empty-box">
          <h3>No reading activity yet</h3>
          <p>
            Research papers you open will automatically appear here for quick return access.
          </p>
          <Link to="/papers" className="btn btn-primary">
            Browse Research Papers
          </Link>
        </div>
      ) : (
        <section className="panel" style={{ padding: 0, overflow: "hidden" }}>
          <div className="list-stack">
            {papers.map((paper) => (
              <div className="list-row" key={paper._id}>
                <div style={{ display: "flex", gap: 12, minWidth: 0, flex: 1 }}>
                  <span className="quick-action-icon">
                    <HistoryIcon size={18} />
                  </span>

                  <div style={{ minWidth: 0, flex: 1 }}>
                    <Link
                      to={`/papers/${paper._id}`}
                      className="paper-card-title"
                      style={{ fontSize: "1rem" }}
                    >
                      {paper.title || "Untitled Research Paper"}
                    </Link>

                    <div className="paper-card-meta" style={{ marginTop: 3 }}>
                      <span>{paper.author}</span>
                      {paper.course ? <span> · {paper.course}</span> : null}
                      {paper.year ? <span> · {paper.year}</span> : null}
                    </div>

                    <p className="field-hint" style={{ marginTop: 4 }}>
                      Viewed {formatDateTime(paper.viewedAt)}
                    </p>
                  </div>
                </div>

                <Link
                  to={`/papers/${paper._id}`}
                  className="btn btn-secondary btn-sm"
                >
                  Open
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default ActivityHistory;
