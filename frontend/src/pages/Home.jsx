
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../api/axios";

const StarIcon = ({ filled }) => (
  <svg
    width="19"
    height="19"
    viewBox="0 0 20 20"
    fill={filled ? "#c9a227" : "none"}
  >
    <path
      d="M10 1.8l2.47 5.4 5.73.6-4.3 3.94 1.2 5.66L10 14.7l-5.1 2.7 1.2-5.66-4.3-3.94 5.73-.6L10 1.8z"
      stroke="#c9a227"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
  </svg>
);

const SearchIcon = () => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <circle
      cx="9"
      cy="9"
      r="6.5"
      stroke="currentColor"
      strokeWidth="1.6"
    />
    <path
      d="M14 14L18 18"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

const FilterIcon = () => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <path
      d="M3 5h14M5.5 10h9M8 15h4"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

function Home() {
  const [searchParams, setSearchParams] = useSearchParams();

  const courseFilter = searchParams.get("course") || "";

  const [papers, setPapers] = useState([]);
  const [categories, setCategories] = useState([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [year, setYear] = useState("");
  const [selectedCourse, setSelectedCourse] = useState(courseFilter);
  const [sort, setSort] = useState("newest");

  const [searchHistory, setSearchHistory] = useState([]);

  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchPapers = async (filters = {}) => {
    setLoading(true);
    setError("");

    const searchValue =
      filters.search !== undefined ? filters.search : searchTerm;

    const yearValue =
      filters.year !== undefined ? filters.year : year;

    const courseValue =
      filters.course !== undefined ? filters.course : selectedCourse;

    const sortValue =
      filters.sort !== undefined ? filters.sort : sort;

    try {
      const response = await api.get("/papers", {
        params: {
          search: searchValue || undefined,
          year: yearValue || undefined,
          course: courseValue || undefined,
          sort: sortValue || "newest",
        },
      });

      setPapers(response.data);
    } catch (err) {
      console.error("Fetch papers error:", err);
      setError("Failed to load papers. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await api.get("/papers/categories/list");
      setCategories(response.data);
    } catch (err) {
      console.error("Fetch categories error:", err);
    }
  };

  const fetchHistory = async () => {
    try {
      const response = await api.get("/users/search-history");
      setSearchHistory(response.data);
    } catch (err) {
      console.error("Search history error:", err);
    }
  };

  useEffect(() => {
    setSelectedCourse(courseFilter);
    fetchPapers({ course: courseFilter });
  }, [courseFilter]);

  useEffect(() => {
    fetchCategories();
    fetchHistory();
  }, []);

  const handleSearch = async (e) => {
    e.preventDefault();

    await fetchPapers({
      search: searchTerm,
      year,
      course: selectedCourse,
      sort,
    });

    fetchHistory();
  };

  const handleSortChange = (e) => {
    const value = e.target.value;

    setSort(value);

    fetchPapers({
      search: searchTerm,
      year,
      course: selectedCourse,
      sort: value,
    });
  };

  const handleHistoryClick = async (term) => {
    setSearchTerm(term);

    await fetchPapers({
      search: term,
      year,
      course: selectedCourse,
      sort,
    });

    fetchHistory();
  };

  const handleClearHistory = async () => {
    try {
      await api.delete("/users/search-history");
      setSearchHistory([]);
    } catch (err) {
      console.error("Clear search history error:", err);
      alert("Could not clear search history.");
    }
  };

  const handleApplyFilters = async () => {
    setSearchParams(
      selectedCourse ? { course: selectedCourse } : {}
    );

    await fetchPapers({
      search: searchTerm,
      year,
      course: selectedCourse,
      sort,
    });

    setShowFilters(false);
  };

  const handleClearFilters = async () => {
    setSearchTerm("");
    setYear("");
    setSelectedCourse("");
    setSort("newest");
    setSearchParams({});
    setShowFilters(false);

    await fetchPapers({
      search: "",
      year: "",
      course: "",
      sort: "newest",
    });
  };

  const toggleBookmark = async (e, paperId) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      const response = await api.post(`/bookmarks/${paperId}`);

      setPapers((prev) =>
        prev.map((paper) =>
          paper._id === paperId
            ? {
                ...paper,
                isBookmarked: response.data.isBookmarked,
              }
            : paper
        )
      );
    } catch (err) {
      console.error("Bookmark error:", err);
      alert("Could not update bookmark. Please try again.");
    }
  };

  const activeFilterCount = [
    year !== "",
    selectedCourse !== "",
  ].filter(Boolean).length;

  const hasActiveFilters =
    searchTerm.trim() !== "" ||
    year !== "" ||
    selectedCourse !== "" ||
    sort !== "newest";

  return (
    <div className="page home-page">
      <div className="page-heading home-page-heading">
        <span className="eyebrow-plain">ARCHIVE</span>
        <h2>Research Papers</h2>
        <p className="page-subtitle">
          Browse approved capstone and thesis papers submitted by previous
          students.
        </p>
      </div>

      {/* SEARCH */}
      <section className="home-search-section">
        <form className="home-search-form" onSubmit={handleSearch}>
          <div className="home-search-field">
            <label htmlFor="home-search-input">SEARCH USING</label>

            <div className="home-search-input-row">
              <input
                id="home-search-input"
                type="search"
                placeholder="Title, author, or keyword..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />

              <button
                type="submit"
                className="home-search-button"
                aria-label="Search research papers"
                title="Search"
              >
                <SearchIcon />
              </button>
            </div>
          </div>
        </form>

        {/* SORT AND FILTER CONTROLS */}
        <div className="home-controls-row">
          <div className="home-sort-control">
            <label htmlFor="home-sort-select">SORT BY:</label>

            <select
              id="home-sort-select"
              value={sort}
              onChange={handleSortChange}
              aria-label="Sort research papers"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="title-asc">Title A–Z</option>
              <option value="title-desc">Title Z–A</option>
            </select>
          </div>

          <button
            type="button"
            className={`home-filter-button ${
              showFilters ? "active" : ""
            }`}
            onClick={() => setShowFilters((prev) => !prev)}
          >
            <FilterIcon />
            <span>Filters</span>

            {activeFilterCount > 0 && (
              <span className="home-filter-count">
                {activeFilterCount}
              </span>
            )}
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              className="home-clear-button"
              onClick={handleClearFilters}
            >
              Clear
            </button>
          )}
        </div>

        {/* FILTER PANEL */}
        {showFilters && (
          <>
            <button
              type="button"
              className="home-filter-backdrop"
              aria-label="Close filters"
              onClick={() => setShowFilters(false)}
            />

            <div className="home-filter-panel">
              <div className="home-filter-heading">
                <div>
                  <span>REFINE RESULTS</span>
                  <h3>Filter Research Papers</h3>
                </div>

                <button
                  type="button"
                  className="home-filter-close"
                  onClick={() => setShowFilters(false)}
                  aria-label="Close filters"
                >
                  ×
                </button>
              </div>

              <div className="home-filter-fields">
                <div className="home-filter-field">
                  <label htmlFor="home-year-filter">Year</label>
                  <input
                    id="home-year-filter"
                    type="number"
                    min="1900"
                    max={new Date().getFullYear() + 1}
                    placeholder="All years"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                  />
                </div>

                <div className="home-filter-field">
                  <label htmlFor="home-course-filter">Program</label>
                  <select
                    id="home-course-filter"
                    value={selectedCourse}
                    onChange={(e) =>
                      setSelectedCourse(e.target.value)
                    }
                  >
                    <option value="">All Programs</option>

                    {categories.map((category) => (
                      <option
                        key={category.course}
                        value={category.course}
                      >
                        {category.course} ({category.count})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="home-filter-actions">
                <button
                  type="button"
                  className="home-filter-reset"
                  onClick={() => {
                    setYear("");
                    setSelectedCourse("");
                  }}
                >
                  Reset Filters
                </button>

                <button
                  type="button"
                  className="home-filter-apply"
                  onClick={handleApplyFilters}
                >
                  Apply Filters
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* SEARCH HISTORY */}
      {searchHistory.length > 0 && (
        <div className="home-search-history">
          <div className="home-history-heading">
            <span>RECENT SEARCHES</span>

            <button
              type="button"
              onClick={handleClearHistory}
            >
              Clear history
            </button>
          </div>

          <div className="home-history-list">
            {searchHistory.map((term) => (
              <button
                key={term}
                type="button"
                className="home-history-chip"
                onClick={() => handleHistoryClick(term)}
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* RESULTS */}
      <div className="home-results-heading">
        <div>
          <span>REPOSITORY</span>
          <h3>Available Research Papers</h3>
        </div>

        {!loading && !error && (
          <span className="home-results-count">
            {papers.length} {papers.length === 1 ? "paper" : "papers"}
          </span>
        )}
      </div>

      {loading && (
        <p className="hint-text">Loading papers...</p>
      )}

      {error && (
        <p className="error-message">{error}</p>
      )}

      {!loading && !error && papers.length === 0 && (
        <div className="empty-state home-empty-state">
          <h3>No papers found</h3>
          <p>
            No matching papers in the archive yet. Try another keyword
            or adjust your filters.
          </p>

          {hasActiveFilters && (
            <button
              type="button"
              className="home-empty-reset"
              onClick={handleClearFilters}
            >
              Clear Search and Filters
            </button>
          )}
        </div>
      )}

      {!loading && !error && papers.length > 0 && (
        <div className="home-paper-list">
          {papers.map((paper) => (
            <article className="home-paper-item" key={paper._id}>
              <div className="home-paper-main">
                <Link
                  to={`/papers/${paper._id}`}
                  className="home-paper-title-link"
                >
                  <h3>{paper.title}</h3>
                </Link>

                <div className="home-paper-metadata">
                  <span>{paper.author}</span>
                  <span className="home-meta-dot">•</span>
                  <span>{paper.year}</span>
                  <span className="home-meta-dot">•</span>
                  <span>{paper.course}</span>
                </div>

                <p className="home-paper-abstract">
                  {(paper.abstract || "").slice(0, 180)}
                  {paper.abstract?.length > 180 ? "..." : ""}
                </p>

                <Link
                  to={`/papers/${paper._id}`}
                  className="home-paper-view"
                >
                  View Paper <span>→</span>
                </Link>
              </div>

              <button
                type="button"
                className="bookmark-button home-paper-bookmark"
                onClick={(e) => toggleBookmark(e, paper._id)}
                title={
                  paper.isBookmarked
                    ? "Remove bookmark"
                    : "Save for later"
                }
                aria-label={
                  paper.isBookmarked
                    ? "Remove bookmark"
                    : "Save for later"
                }
              >
                <StarIcon filled={paper.isBookmarked} />
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default Home;