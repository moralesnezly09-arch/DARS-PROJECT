import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import PaperCard from "../components/PaperCard";
import {
  ArrowRightIcon,
  BookmarkIcon,
  CategoriesIcon,
  HistoryIcon,
  PapersIcon,
  RibbonIcon,
  SearchIcon,
  UploadCloudIcon,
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

  const handleClearSearchHistory = async () => {
    try {
      await api.delete("/users/search-history");
      setSearchHistory([]);
    } catch {
      // ignore
    }
  };

  const firstName = user?.name?.trim()?.split(" ")[0] || "Student";

  return (
    <div className="page-stack">
      {/* 1. Welcome & Search */}
      <section className="hero-banner student-hero-banner">
        <div className="hero-banner-top student-hero-top">
          <div className="student-hero-brand">
            <img src="/logo.jpg" alt="CICS Logo" className="student-hero-logo" />
            <div style={{ minWidth: 0 }}>
              <span className="hero-eyebrow">CICS Research Archive</span>
              <h2>Welcome, {firstName}</h2>
            </div>
          </div>
          {user?.program && (
            <span className="badge badge-maroon">{user.program}</span>
          )}
        </div>

        <p>
          Discover approved BSIT and BSIS thesis and capstone studies, or submit your research.
        </p>

        <form className="hero-search-form student-hero-search-form" onSubmit={handleSearchSubmit}>
          <div className="hero-search-input-wrap">
            <SearchIcon size={18} />
            <input
              type="search"
              className="hero-search-input"
              placeholder="Search title, author, or keyword..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Search research papers"
            />
          </div>
          <button
            type="submit"
            className="hero-search-btn student-hero-search-btn"
            aria-label="Search research papers"
          >
            <ArrowRightIcon size={18} />
          </button>
        </form>
      </section>

      {/* 2. Quick Access Grid (3x2 horizontal tiles on mobile/tablet, 3x2 on desktop) */}
      <section className="quick-actions-row quick-actions-3 student-quick-actions">
        <Link to="/papers" className="quick-action-card">
          <span className="quick-action-icon">
            <PapersIcon size={18} />
          </span>
          <div>
            <strong>Browse Papers</strong>
            <span>Search & filter</span>
          </div>
        </Link>

        <Link to="/bookmarks" className="quick-action-card">
          <span className="quick-action-icon">
            <BookmarkIcon size={18} />
          </span>
          <div>
            <strong>Bookmarks</strong>
            <span>{bookmarkCount} saved</span>
          </div>
        </Link>

        <Link to="/categories" className="quick-action-card">
          <span className="quick-action-icon">
            <CategoriesIcon size={18} />
          </span>
          <div>
            <strong>Categories</strong>
            <span>BSIT & BSIS</span>
          </div>
        </Link>

        <Link to="/activity-history" className="quick-action-card">
          <span className="quick-action-icon">
            <HistoryIcon size={18} />
          </span>
          <div>
            <strong>Activity Log</strong>
            <span>Recently viewed</span>
          </div>
        </Link>

        <Link to="/submit-paper" className="quick-action-card">
          <span className="quick-action-icon">
            <UploadCloudIcon size={18} />
          </span>
          <div>
            <strong>Submit Paper</strong>
            <span>Proposal or Final</span>
          </div>
        </Link>

        <Link to="/colloquium" className="quick-action-card">
          <span className="quick-action-icon">
            <RibbonIcon size={18} />
          </span>
          <div>
            <strong>Colloquium</strong>
            <span>Research Congress</span>
          </div>
        </Link>
      </section>

      {/* 3. Recent Searches Card */}
      {searchHistory.length > 0 && (
        <section className="panel recent-searches-panel">
          <div className="section-header-row" style={{ marginBottom: 10 }}>
            <h3 style={{ fontSize: "0.96rem" }}>Recent Searches</h3>
            <button
              type="button"
              className="btn-link"
              onClick={handleClearSearchHistory}
            >
              Clear
            </button>
          </div>

          <div className="chip-row">
            {searchHistory.slice(0, 6).map((term) => (
              <button
                key={term}
                type="button"
                className="chip-btn"
                onClick={() =>
                  navigate(`/papers?search=${encodeURIComponent(term)}`)
                }
              >
                <SearchIcon size={13} />
                <span>{term}</span>
              </button>
            ))}
          </div>
        </section>
      )}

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
