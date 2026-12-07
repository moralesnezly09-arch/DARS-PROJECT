import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { CICS_PROGRAMS } from "../constants/academic";

const PROGRAM_DESCRIPTIONS = {
  BSIT: "Capstone projects and applied studies in software development, networking, cybersecurity, and web/mobile systems.",
  BSIS: "Information systems research, enterprise workflows, data management, and organizational technology solutions.",
};

function Categories() {
  const [categories, setCategories] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await api.get("/papers/categories/list");
        setCategories(Array.isArray(response.data) ? response.data : []);
      } catch (err) {
        setError("Unable to load academic categories.");
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

  const mergedCategories = useMemo(() => {
    const countMap = new Map(
      categories.map((c) => [String(c.course || "").toUpperCase(), Number(c.count) || 0])
    );

    const list = CICS_PROGRAMS.map((prog) => ({
      course: prog.value,
      label: prog.label,
      description: PROGRAM_DESCRIPTIONS[prog.value] || "",
      count: countMap.get(prog.value) || 0,
    }));

    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (item) =>
        item.course.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q)
    );
  }, [categories, query]);

  const totalPapers = mergedCategories.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">Program Directory</span>
          <h2>Research Categories</h2>
          <p className="page-subtitle">
            Browse archived research papers organized by CICS academic program.
          </p>
        </div>

        <span className="badge badge-maroon">{totalPapers} total papers</span>
      </div>

      <div className="panel" style={{ padding: 14 }}>
        <div className="field">
          <label htmlFor="category-search">Filter Categories</label>
          <input
            id="category-search"
            className="input"
            type="search"
            placeholder="Search BSIT or BSIS..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="panel">
          <p className="field-hint">Loading categories...</p>
        </div>
      ) : mergedCategories.length === 0 ? (
        <div className="empty-box">
          <h3>No matching programs</h3>
          <p>Try clearing the category search input.</p>
        </div>
      ) : (
        <div className="category-grid">
          {mergedCategories.map((cat) => (
            <Link
              key={cat.course}
              to={`/papers?course=${encodeURIComponent(cat.course)}`}
              className="category-card"
            >
              <div className="category-card-top">
                <span className="category-code">{cat.course}</span>
                <span className="badge badge-gold">
                  {cat.count} {cat.count === 1 ? "paper" : "papers"}
                </span>
              </div>

              <div>
                <h3 style={{ fontSize: "1rem", marginBottom: 4 }}>{cat.label}</h3>
                <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--text-muted)" }}>
                  {cat.description}
                </p>
              </div>

              <span className="btn-link" style={{ marginTop: "auto" }}>
                Browse {cat.course} papers →
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default Categories;
