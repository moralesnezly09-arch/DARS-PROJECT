import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api/axios";
import { CICS_PROGRAMS } from "../constants/academic";
import { useToast } from "../context/ToastContext";
import PaperCard from "../components/PaperCard";
import PaperSkeletons from "../components/PaperSkeletons";
import Pagination from "../components/Pagination";
import { SearchIcon } from "../components/Icons";

const PAGE_SIZE = 8;
const DEFAULT_SEMESTERS = ["1st Semester", "2nd Semester", "Summer"];

function ResearchPapers() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();
  const [viewMode, setViewMode] = useState("grid");

  const initialSearch = searchParams.get("search") || "";
  const initialCourse = searchParams.get("course") || "";
  const initialYear = searchParams.get("year") || "";
  const initialSemester = searchParams.get("semester") || "";
  const initialSort = searchParams.get("sort") || "newest";

  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [course, setCourse] = useState(initialCourse);
  const [year, setYear] = useState(initialYear);
  const [semester, setSemester] = useState(initialSemester);
  const [sort, setSort] = useState(initialSort);

  const [programOptions, setProgramOptions] = useState(CICS_PROGRAMS);
  const [semesterOptions, setSemesterOptions] = useState(DEFAULT_SEMESTERS);
  const [papers, setPapers] = useState([]);
  const [searchHistory, setSearchHistory] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchPapers = async (paramsOverride) => {
    const active = paramsOverride || {
      search: searchTerm,
      course,
      year,
      semester,
      sort,
    };

    try {
      setLoading(true);
      setError("");

      const response = await api.get("/papers", {
        params: {
          search: active.search?.trim() || undefined,
          course: active.course || undefined,
          year: active.year || undefined,
          semester: active.semester || undefined,
          sort: active.sort || "newest",
        },
      });

      setPapers(Array.isArray(response.data) ? response.data : []);
      setPage(1);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load research papers."
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    try {
      const response = await api.get("/users/search-history");
      setSearchHistory(response.data || []);
    } catch (err) {
      console.error("Search history lookup failed:", err);
    }
  };

  useEffect(() => {
    const nextSearch = searchParams.get("search") || "";
    const nextCourse = searchParams.get("course") || "";
    const nextYear = searchParams.get("year") || "";
    const nextSemester = searchParams.get("semester") || "";
    const nextSort = searchParams.get("sort") || "newest";

    setSearchTerm(nextSearch);
    setCourse(nextCourse);
    setYear(nextYear);
    setSemester(nextSemester);
    setSort(nextSort);

    fetchPapers({
      search: nextSearch,
      course: nextCourse,
      year: nextYear,
      semester: nextSemester,
      sort: nextSort,
    });
  }, [searchParams]);

  useEffect(() => {
    fetchHistory();
    api
      .get("/settings/academic")
      .then((res) => {
        if (Array.isArray(res.data?.programs) && res.data.programs.length > 0) {
          setProgramOptions(
            res.data.programs.map((p) => ({
              value: p.code,
              label: `${p.code} — ${p.name}`,
            }))
          );
        }
        if (Array.isArray(res.data?.semesters) && res.data.semesters.length > 0) {
          setSemesterOptions(res.data.semesters);
        }
      })
      .catch(() => {});
  }, []);

  const updateQueryParams = (next) => {
    const params = {};
    if (next.search?.trim()) params.search = next.search.trim();
    if (next.course) params.course = next.course;
    if (next.year) params.year = next.year;
    if (next.semester) params.semester = next.semester;
    if (next.sort && next.sort !== "newest") params.sort = next.sort;
    setSearchParams(params);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    updateQueryParams({ search: searchTerm, course, year, semester, sort });
    if (searchTerm.trim()) {
      setTimeout(fetchHistory, 300);
    }
  };

  const handleClear = () => {
    setSearchTerm("");
    setCourse("");
    setYear("");
    setSemester("");
    setSort("newest");
    setSearchParams({});
  };

  const handleToggleBookmark = async (paperId) => {
    try {
      const response = await api.post(`/bookmarks/${paperId}`);
      setPapers((prev) =>
        prev.map((paper) =>
          paper._id === paperId
            ? { ...paper, isBookmarked: Boolean(response.data.isBookmarked) }
            : paper
        )
      );
      showToast(
        response.data.isBookmarked ? "Saved to Bookmarks" : "Removed from Bookmarks",
        response.data.isBookmarked ? "success" : "info"
      );
    } catch (err) {
      showToast(
        err.response?.data?.message || "Could not update bookmark.",
        "error"
      );
    }
  };

  const totalPages = Math.max(1, Math.ceil(papers.length / PAGE_SIZE));
  const paginatedPapers = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return papers.slice(start, start + PAGE_SIZE);
  }, [papers, page]);

  const hasFilters = Boolean(
    searchTerm.trim() || course || year || semester || sort !== "newest"
  );

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">CICS Research Archive</span>
          <h2>Research Papers</h2>
          <p className="page-subtitle">
            Search approved BSIT and BSIS studies by title, author, keyword, year, or program.
          </p>
        </div>
        {!loading && (
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <div className="view-toggle-group" role="group" aria-label="View layout">
              <button
                type="button"
                className={`view-toggle-btn ${viewMode === "grid" ? "is-active" : ""}`}
                onClick={() => setViewMode("grid")}
              >
                Grid
              </button>
              <button
                type="button"
                className={`view-toggle-btn ${viewMode === "list" ? "is-active" : ""}`}
                onClick={() => setViewMode("list")}
              >
                List
              </button>
            </div>
            <span className="badge badge-maroon">
              {papers.length} {papers.length === 1 ? "paper" : "papers"}
            </span>
          </div>
        )}
      </div>

      <form className="filter-toolbar" onSubmit={handleSubmit}>
        <div className="filter-row">
          <div className="field">
            <label htmlFor="papers-search">Title, Author, or Keyword</label>
            <input
              id="papers-search"
              className="input"
              type="search"
              placeholder="e.g. inventory, machine learning, Santos..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="papers-program">Program</label>
            <select
              id="papers-program"
              className="select"
              value={course}
              onChange={(e) => {
                const nextCourse = e.target.value;
                setCourse(nextCourse);
                updateQueryParams({
                  search: searchTerm,
                  course: nextCourse,
                  year,
                  semester,
                  sort,
                });
              }}
            >
              <option value="">All CICS Programs</option>
              {programOptions.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.value}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="papers-year">Year</label>
            <input
              id="papers-year"
              className="input"
              type="number"
              min="1990"
              max={new Date().getFullYear() + 1}
              placeholder="Any year"
              value={year}
              onChange={(e) => setYear(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="papers-semester">Semester</label>
            <select
              id="papers-semester"
              className="select"
              value={semester}
              onChange={(e) => {
                const nextSemester = e.target.value;
                setSemester(nextSemester);
                updateQueryParams({
                  search: searchTerm,
                  course,
                  year,
                  semester: nextSemester,
                  sort,
                });
              }}
            >
              <option value="">All Semesters</option>
              {semesterOptions.map((sem) => (
                <option key={sem} value={sem}>
                  {sem}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="papers-sort">Sort By</label>
            <select
              id="papers-sort"
              className="select"
              value={sort}
              onChange={(e) => {
                const nextSort = e.target.value;
                setSort(nextSort);
                updateQueryParams({
                  search: searchTerm,
                  course,
                  year,
                  semester,
                  sort: nextSort,
                });
              }}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="title-asc">Title (A–Z)</option>
              <option value="title-desc">Title (Z–A)</option>
            </select>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button type="submit" className="btn btn-primary">
              <SearchIcon size={16} />
              <span>Search</span>
            </button>

            {hasFilters && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleClear}
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {searchHistory.length > 0 && (
          <div className="chip-row">
            <span className="field-hint" style={{ alignSelf: "center" }}>
              Recent:
            </span>
            {searchHistory.slice(0, 6).map((term) => (
              <button
                key={term}
                type="button"
                className="chip-btn"
                onClick={() => {
                  setSearchTerm(term);
                  updateQueryParams({ search: term, course, year, sort });
                }}
              >
                {term}
              </button>
            ))}
          </div>
        )}
      </form>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <PaperSkeletons count={4} listView={viewMode === "list"} />
      ) : paginatedPapers.length === 0 ? (
        <div className="empty-box">
          <h3>No matching research papers</h3>
          <p>
            Try adjusting your search keywords or clearing your program and year filters.
          </p>
          {hasFilters && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleClear}
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className={viewMode === "list" ? "paper-list-view" : "paper-grid"}>
            {paginatedPapers.map((paper) => (
              <PaperCard
                key={paper._id}
                paper={paper}
                onToggleBookmark={handleToggleBookmark}
              />
            ))}
          </div>

          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={papers.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            itemLabel="papers"
          />
        </>
      )}
    </div>
  );
}

export default ResearchPapers;
