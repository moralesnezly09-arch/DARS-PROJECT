import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import PaperCard from "../components/PaperCard";
import {
  BookmarkIcon,
  CategoriesIcon,
  PapersIcon,
  PlusIcon,
  SearchIcon,
} from "../components/Icons";

function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState("");
  const [recentPapers, setRecentPapers] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [searchHistory, setSearchHistory] = useState([]);
  const [bookmarkCount, setBookmarkCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const [papersRes, viewedRes, historyRes, bookmarksRes] =
          await Promise.allSettled([
            api.get("/papers", { params: { sort: "newest" } }),
            api.get("/papers/recently-viewed"),
            api.get("/users/search-history"),
            api.get("/bookmarks"),
          ]);

        if (!mounted) return;

        if (papersRes.status === "fulfilled") {
          setRecentPapers((papersRes.value.data || []).slice(0, 4));
        } else {
          setError("Unable to load research papers.");
        }

        if (viewedRes.status === "fulfilled") {
          setRecentlyViewed((viewedRes.value.data || []).slice(0, 3));
        }

        if (historyRes.status === "fulfilled") {
          setSearchHistory(historyRes.value.data || []);
        }

        if (bookmarksRes.status === "fulfilled") {
          setBookmarkCount((bookmarksRes.value.data || []).length);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadDashboard();
    return () => {
      mounted = false;
    };
  }, []);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const query = searchInput.trim();
    navigate(query ? `/papers?search=${encodeURIComponent(query)}` : "/papers");
  };

  const handleToggleBookmark = async (paperId) => {
    try {
      const response = await api.post(`/bookmarks/${paperId}`);
      const nextFlag = Boolean(response.data.isBookmarked);

      setRecentPapers((items) =>
        items.map((item) =>
          item._id === paperId ? { ...item, isBookmarked: nextFlag } : item
        )
      );
      setBookmarkCount((count) => Math.max(0, count + (nextFlag ? 1 : -1)));
    } catch (err) {
      window.alert(
        err.response?.data?.message || "Could not update bookmark."
      );
    }
  };

  const firstName = user?.name?.trim()?.split(" ")[0] || "Student";

  return (
    <div className="page-stack">
      {/* 1. Welcome & Search */}
      <section className="hero-banner">
        <div className="hero-banner-top">
          <div>
            <span className="hero-eyebrow">CICS Research Archive</span>
            <h2>Welcome, {firstName}</h2>
            <p>
              Search approved BSIT and BSIS student research papers or submit your own study.
            </p>
          </div>
          <div className="page-actions">
            {user?.program && (
              <span className="badge badge-maroon">{user.program}</span>
            )}
            <Link to="/submit-paper" className="btn btn-primary btn-sm">
              Submit Paper
            </Link>
            <Link to="/my-submissions" className="btn btn-secondary btn-sm">
              My Submissions
            </Link>
          </div>
        </div>

        <form className="hero-search-form" onSubmit={handleSearchSubmit}>
          <div className="hero-search-input-wrap">
            <SearchIcon size={18} />
            <input
              type="search"
              className="hero-search-input"
              placeholder="Search research title, author, or keyword..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Search research papers"
            />
          </div>
          <button type="submit" className="hero-search-btn">
            Search
          </button>
        </form>

        {searchHistory.length > 0 && (
          <div className="chip-row" style={{ alignItems: "center" }}>
            <span className="field-hint">Recent:</span>
            {searchHistory.slice(0, 5).map((term) => (
              <button
                key={term}
                type="button"
                className="chip-btn"
                onClick={() =>
                  navigate(`/papers?search=${encodeURIComponent(term)}`)
                }
              >
                {term}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 2. Quick Access Grid (4-across desktop, 2x2 mobile/tablet) */}
      <section className="quick-actions-row">
        <Link to="/papers" className="quick-action-card">
          <span className="quick-action-icon">
            <PapersIcon size={19} />
          </span>
          <div>
            <strong>All Research Papers</strong>
            <span>Search & filter archive</span>
          </div>
        </Link>

        <Link to="/submit-paper" className="quick-action-card">
          <span className="quick-action-icon">
            <PlusIcon size={19} />
          </span>
          <div>
            <strong>Submit Research</strong>
            <span>Upload paper & sheet</span>
          </div>
        </Link>

        <Link to="/categories" className="quick-action-card">
          <span className="quick-action-icon">
            <CategoriesIcon size={19} />
          </span>
          <div>
            <strong>Browse by Program</strong>
            <span>BSIT & BSIS studies</span>
          </div>
        </Link>

        <Link to="/bookmarks" className="quick-action-card">
          <span className="quick-action-icon">
            <BookmarkIcon size={19} />
          </span>
          <div>
            <strong>Saved Bookmarks ({bookmarkCount})</strong>
            <span>Your reading list</span>
          </div>
        </Link>
      </section>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      {/* 3. Recently Uploaded Papers */}
      <section>
        <div className="section-header-row">
          <h3>Recently Uploaded Papers</h3>
          <Link to="/papers" className="btn-link">
            View all →
          </Link>
        </div>

        {loading ? (
          <div className="panel">
            <p className="field-hint">Loading recent papers...</p>
          </div>
        ) : recentPapers.length === 0 ? (
          <div className="empty-box">
            <h3>No papers uploaded yet</h3>
            <p>Approved BSIT and BSIS research papers will appear here.</p>
          </div>
        ) : (
          <div className="paper-grid">
            {recentPapers.map((paper) => (
              <PaperCard
                key={paper._id}
                paper={paper}
                onToggleBookmark={handleToggleBookmark}
              />
            ))}
          </div>
        )}
      </section>

      {/* 4. Compact Recently Viewed Strip */}
      {recentlyViewed.length > 0 && (
        <section className="panel" style={{ padding: "14px 18px" }}>
          <div className="section-header-row" style={{ marginBottom: 8 }}>
            <h3 style={{ fontSize: "1rem" }}>Recently Viewed</h3>
            <Link to="/activity-history" className="btn-link">
              Full history →
            </Link>
          </div>

          <div className="inbox-list">
            {recentlyViewed.map((paper) => (
              <Link
                key={`viewed-${paper._id}`}
                to={`/papers/${paper._id}`}
                className="inbox-item"
                style={{ padding: "10px 4px" }}
              >
                <div className="inbox-item-body">
                  <div className="inbox-item-top">
                    <strong style={{ fontSize: "0.9rem" }}>{paper.title}</strong>
                    <span className="badge">{paper.course}</span>
                  </div>
                  <p className="inbox-item-preview">
                    {paper.author} · {paper.year}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default Home;
