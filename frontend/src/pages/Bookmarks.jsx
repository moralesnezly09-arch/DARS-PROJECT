import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

const StarIcon = ({ filled }) => (
  <svg width="19" height="19" viewBox="0 0 20 20" fill={filled ? "#c9a227" : "none"}>
    <path
      d="M10 1.8l2.47 5.4 5.73.6-4.3 3.94 1.2 5.66L10 14.7l-5.1 2.7 1.2-5.66-4.3-3.94 5.73-.6L10 1.8z"
      stroke="#c9a227"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
  </svg>
);

function Bookmarks() {
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchBookmarks = async () => {
    setLoading(true);
    try {
      const response = await api.get("/bookmarks");
      setPapers(response.data);
    } catch (err) {
      setError("Failed to load your bookmarks.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookmarks();
  }, []);

  const removeBookmark = async (e, paperId) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await api.post(`/bookmarks/${paperId}`);
      setPapers((prev) => prev.filter((p) => p._id !== paperId));
    } catch (err) {
      alert("Could not update bookmark. Please try again.");
    }
  };

  return (
    <div className="page">
      <div className="page-heading">
        <span className="eyebrow-plain">Saved</span>
        <h2>My Bookmarks</h2>
        <p className="page-subtitle">Papers you've saved for later reading.</p>
      </div>

      {loading && <p className="hint-text">Loading your bookmarks...</p>}
      {error && <p className="error-message">{error}</p>}

      {!loading && !error && papers.length === 0 && (
        <div className="empty-state">
          <p>You haven't bookmarked any papers yet. Click the star icon on a paper to save it here.</p>
        </div>
      )}

      <div className="paper-list">
        {papers.map((paper) => (
          <Link to={`/papers/${paper._id}`} key={paper._id} className="paper-card">
            <div className="paper-card-body">
              <h3>{paper.title}</h3>
              <div className="paper-meta-row">
                <span className="paper-author">{paper.author}</span>
                <span className="paper-badge">{paper.year}</span>
                <span className="paper-badge paper-badge-course">{paper.course}</span>
              </div>
              <p className="paper-abstract-preview">
                {paper.abstract.slice(0, 160)}...
              </p>
            </div>

            <button
              className="bookmark-button"
              onClick={(e) => removeBookmark(e, paper._id)}
              title="Remove bookmark"
            >
              <StarIcon filled={true} />
            </button>

            <span className="paper-card-arrow" aria-hidden="true">→</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default Bookmarks;