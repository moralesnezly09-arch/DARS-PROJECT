import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import PaperCard from "../components/PaperCard";
import Pagination, { usePagination } from "../components/Pagination";
import { PlusIcon, TrashIcon } from "../components/Icons";

function Bookmarks() {
  const [papers, setPapers] = useState([]);
  const [collections, setCollections] = useState([]);
  const [selectedCollectionId, setSelectedCollectionId] = useState("all");
  const [search, setSearch] = useState("");
  const [newCollectionName, setNewCollectionName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");
      const [bookmarksRes, collectionsRes] = await Promise.all([
        api.get("/bookmarks"),
        api.get("/bookmarks/collections"),
      ]);
      setPapers(Array.isArray(bookmarksRes.data) ? bookmarksRes.data : []);
      setCollections(Array.isArray(collectionsRes.data) ? collectionsRes.data : []);
    } catch (err) {
      setError("Failed to load your saved bookmarks.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRemoveBookmark = async (paperId) => {
    try {
      await api.post(`/bookmarks/${paperId}`);
      setPapers((prev) => prev.filter((p) => p._id !== paperId));
      setCollections((prev) =>
        prev.map((col) => ({
          ...col,
          papers: (col.papers || []).filter((p) => (p._id || p) !== paperId),
        }))
      );
    } catch (err) {
      window.alert("Could not update bookmark. Please try again.");
    }
  };

  const handleCreateCollection = async (event) => {
    event.preventDefault();
    const name = newCollectionName.trim();
    if (!name) return;

    try {
      const response = await api.post("/bookmarks/collections", { name });
      setCollections((prev) => [...prev, response.data.collection]);
      setNewCollectionName("");
    } catch (err) {
      window.alert(
        err.response?.data?.message || "Could not create collection."
      );
    }
  };

  const handleDeleteCollection = async (collectionId) => {
    if (!window.confirm("Delete this collection? Your saved papers will remain in Bookmarks.")) {
      return;
    }
    try {
      await api.delete(`/bookmarks/collections/${collectionId}`);
      setCollections((prev) => prev.filter((c) => c._id !== collectionId));
      if (selectedCollectionId === collectionId) {
        setSelectedCollectionId("all");
      }
    } catch (err) {
      window.alert("Could not delete collection.");
    }
  };

  const handleAddToCollection = async (collectionId, paperId) => {
    if (!collectionId) return;
    try {
      await api.post(`/bookmarks/collections/${collectionId}/papers/${paperId}`);
      await fetchData();
    } catch (err) {
      window.alert(
        err.response?.data?.message || "Could not add paper to collection."
      );
    }
  };

  const visiblePapers = useMemo(() => {
    let source = papers;

    if (selectedCollectionId !== "all") {
      const activeCol = collections.find((c) => c._id === selectedCollectionId);
      const ids = new Set(
        (activeCol?.papers || []).map((p) => (p._id || p).toString())
      );
      source = papers.filter((p) => ids.has(p._id.toString()));
    }

    const q = search.trim().toLowerCase();
    if (!q) return source;

    return source.filter(
      (p) =>
        (p.title || "").toLowerCase().includes(q) ||
        (p.author || "").toLowerCase().includes(q) ||
        (p.course || "").toLowerCase().includes(q)
    );
  }, [papers, collections, selectedCollectionId, search]);

  const {
    page,
    setPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems: paginatedPapers,
  } = usePagination(visiblePapers, 8, `${selectedCollectionId}|${search}`);

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">Saved Library</span>
          <h2>My Bookmarks</h2>
          <p className="page-subtitle">
            Search saved research papers and organize them into reading collections.
          </p>
        </div>

        <span className="badge badge-maroon">{papers.length} saved</span>
      </div>

      <section className="panel" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="bookmarks-search">Search Saved Papers</label>
            <input
              id="bookmarks-search"
              className="input"
              type="search"
              placeholder="Search title, author, or program..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <form className="field" onSubmit={handleCreateCollection}>
            <label htmlFor="new-collection-name">New Reading Collection</label>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                id="new-collection-name"
                className="input"
                type="text"
                maxLength={40}
                placeholder="e.g. Chapter 2 References"
                value={newCollectionName}
                onChange={(e) => setNewCollectionName(e.target.value)}
              />
              <button type="submit" className="btn btn-secondary">
                <PlusIcon size={16} />
                <span>Add</span>
              </button>
            </div>
          </form>
        </div>

        {collections.length > 0 && (
          <div className="chip-row">
            <button
              type="button"
              className={`tab-btn ${selectedCollectionId === "all" ? "is-active" : ""}`}
              onClick={() => setSelectedCollectionId("all")}
            >
              All Saved ({papers.length})
            </button>

            {collections.map((col) => (
              <div
                key={col._id}
                style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
              >
                <button
                  type="button"
                  className={`tab-btn ${
                    selectedCollectionId === col._id ? "is-active" : ""
                  }`}
                  onClick={() => setSelectedCollectionId(col._id)}
                >
                  {col.name} ({(col.papers || []).length})
                </button>
                <button
                  type="button"
                  className="icon-btn icon-btn-subtle"
                  style={{ width: 28, height: 28 }}
                  onClick={() => handleDeleteCollection(col._id)}
                  aria-label={`Delete ${col.name} collection`}
                >
                  <TrashIcon size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="panel">
          <p className="field-hint">Loading your bookmarks...</p>
        </div>
      ) : visiblePapers.length === 0 ? (
        <div className="empty-box">
          <h3>
            {papers.length === 0
              ? "No bookmarked papers yet"
              : "No matching saved papers"}
          </h3>
          <p>
            {papers.length === 0
              ? "Browse the research archive and tap the star icon on any paper to save it here."
              : "Try another search query or switch collections."}
          </p>
          {papers.length === 0 && (
            <Link to="/papers" className="btn btn-primary">
              Browse Research Papers
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="paper-grid">
            {paginatedPapers.map((paper) => (
              <div key={paper._id} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <PaperCard
                  paper={{ ...paper, isBookmarked: true }}
                  onToggleBookmark={handleRemoveBookmark}
                />

                {collections.length > 0 && (
                  <select
                    className="select"
                    style={{ minHeight: 34, fontSize: "0.8rem" }}
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        handleAddToCollection(e.target.value, paper._id);
                        e.target.value = "";
                      }
                    }}
                    aria-label={`Add ${paper.title} to a collection`}
                  >
                    <option value="">+ Add to collection...</option>
                    {collections.map((col) => (
                      <option key={col._id} value={col._id}>
                        {col.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            ))}
          </div>

          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={setPage}
            itemLabel="bookmarks"
          />
        </>
      )}
    </div>
  );
}

export default Bookmarks;
