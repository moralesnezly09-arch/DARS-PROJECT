
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

function ActivityHistory() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchActivities = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/papers/recently-viewed");

      const history = response.data.map((paper) => ({
        _id: paper._id,
        paperId: paper._id,
        paperTitle: paper.title,
        createdAt: paper.viewedAt,
      }));

      setActivities(history);
    } catch (err) {
      console.error("Activity history error:", err);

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

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleDateString("en-PH", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatTime = (date) => {
    if (!date) return "";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "";
    }

    return parsedDate.toLocaleTimeString("en-PH", {
      hour: "numeric",
      minute: "2-digit",
    });
  };

  return (
    <div className="page activity-page">
      <div className="activity-page-header">
        <div className="activity-breadcrumb">
          <span>Your Account</span>
          <span className="activity-breadcrumb-divider">/</span>
          <span>My Activity</span>
        </div>

        <h2>My Activity</h2>

        <p className="activity-page-description">
          Keep track of the research papers you have recently viewed.
          Your reading history is saved here for easy access.
        </p>
      </div>

      <section className="activity-history-panel">
        <div className="activity-panel-header">
          <div className="activity-panel-title">
            <div className="activity-heading-icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
            </div>

            <div>
              <h3>Activity History</h3>
              <p>Your recently viewed research papers</p>
            </div>
          </div>

          <button
            type="button"
            className="activity-refresh-button"
            onClick={fetchActivities}
            disabled={loading}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 7v5h-5" />
              <path d="M4 17v-5h5" />
              <path d="M5.6 9a7 7 0 0 1 11.6-2L20 12" />
              <path d="M18.4 15a7 7 0 0 1-11.6 2L4 12" />
            </svg>
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        <div className="activity-summary">
          <div>
            <span className="activity-summary-number">
              {activities.length}
            </span>
            <span className="activity-summary-label">
              {activities.length === 1
                ? "Recorded activity"
                : "Recorded activities"}
            </span>
          </div>

          <span className="activity-summary-note">
            Most recent activity appears first
          </span>
        </div>

        {loading && (
          <div className="activity-status">
            <div className="activity-loader"></div>
            <p>Loading your activity history...</p>
          </div>
        )}

        {!loading && error && (
          <div className="activity-status activity-status-error">
            <div className="activity-status-icon">!</div>
            <h4>Unable to load activity history</h4>
            <p>{error}</p>

            <button
              type="button"
              className="activity-retry-button"
              onClick={fetchActivities}
            >
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && activities.length === 0 && (
          <div className="activity-status">
            <div className="activity-empty-icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5z" />
                <path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20" />
                <path d="M9 7h7" />
                <path d="M9 10h5" />
              </svg>
            </div>

            <h4>No Activities Yet</h4>
            <p>
              You haven't viewed any research papers yet.
              Once you open a paper, it will appear here.
            </p>

            <Link to="/" className="activity-browse-button">
              Browse Research Papers
            </Link>
          </div>
        )}

        {!loading && !error && activities.length > 0 && (
          <div className="activity-list">
            {activities.map((activity) => (
              <article className="activity-item" key={activity._id}>
                <div className="activity-item-icon">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 7v13" />
                    <path d="M12 7c-2.5-2-5.5-2-8-1v13c2.5-1 5.5-1 8 1" />
                    <path d="M12 7c2.5-2 5.5-2 8-1v13c-2.5-1-5.5-1-8 1" />
                  </svg>
                </div>

                <div className="activity-item-content">
                  <div className="activity-item-top">
                    <span className="activity-action-label">
                      Viewed a research paper
                    </span>

                    <span className="activity-date">
                      {formatDate(activity.createdAt)}
                    </span>
                  </div>

                  <Link
                    to={`/papers/${activity.paperId}`}
                    className="activity-paper-title"
                  >
                    {activity.paperTitle || "Untitled Research Paper"}
                  </Link>

                  <div className="activity-item-bottom">
                    <span className="activity-time">
                      {formatTime(activity.createdAt)}
                    </span>

                    <Link
                      to={`/papers/${activity.paperId}`}
                      className="activity-view-link"
                    >
                      View paper
                      <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {!loading && !error && activities.length > 0 && (
          <div className="activity-footer-note">
            <span className="activity-note-icon">i</span>
            <p>
              This page displays your recently viewed research papers.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

export default ActivityHistory;