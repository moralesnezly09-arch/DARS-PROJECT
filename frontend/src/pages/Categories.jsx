
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

function Categories() {
  const [categories, setCategories] = useState([]);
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
        console.error("Failed to load categories:", err);
        setError("Unable to load programs. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

  const totalPapers = categories.reduce(
    (sum, category) => sum + (Number(category.count) || 0),
    0
  );

  return (
    <div className="page category-page">
      <header className="category-header">
        <div className="category-header-copy">
          <span className="category-eyebrow">RESEARCH ARCHIVE</span>
          <h1>Explore by Program</h1>
          <p>
            Discover academic research and student studies organized by
            their respective programs.
          </p>
        </div>

        {!loading && !error && categories.length > 0 && (
          <div className="category-summary">
            <div className="category-summary-item">
              <span className="category-summary-number">
                {String(categories.length).padStart(2, "0")}
              </span>
              <span className="category-summary-label">Programs</span>
            </div>

            <div className="category-summary-divider" />

            <div className="category-summary-item">
              <span className="category-summary-number">
                {totalPapers}
              </span>
              <span className="category-summary-label">Papers</span>
            </div>
          </div>
        )}
      </header>

      <section className="category-directory">
        <div className="category-directory-heading">
          <div>
            <span className="category-directory-eyebrow">DIRECTORY</span>
            <h2>Academic Programs</h2>
          </div>

          {!loading && !error && categories.length > 0 && (
            <span className="category-directory-total">
              {categories.length}{" "}
              {categories.length === 1 ? "program" : "programs"} available
            </span>
          )}
        </div>

        {loading && (
          <div className="category-message">
            <span className="category-spinner" />
            <p>Loading academic programs...</p>
          </div>
        )}

        {!loading && error && (
          <div className="category-message category-message-error">
            <h3>Something went wrong</h3>
            <p>{error}</p>
          </div>
        )}

        {!loading && !error && categories.length === 0 && (
          <div className="category-message">
            <h3>No programs available</h3>
            <p>
              Programs will appear here once research papers have been added
              to the archive.
            </p>
          </div>
        )}

        {!loading && !error && categories.length > 0 && (
          <div className="category-list">
            {categories.map((category, index) => {
              const count = Number(category.count) || 0;

              return (
                <Link
                  key={category.course}
                  to={`/?course=${encodeURIComponent(category.course)}`}
                  className="category-row"
                >
                  <span className="category-row-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <div className="category-row-content">
                    <h3>{category.course}</h3>
                    <span className="category-row-count">
                      {count} {count === 1 ? "research paper" : "research papers"}
                    </span>
                  </div>

                  <span className="category-row-action">
                    <span>Browse collection</span>
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M7 17 17 7" />
                      <path d="M7 7h10v10" />
                    </svg>
                  </span>
                </Link>
              );
            })}
          </div>
        )}

        {!loading && !error && categories.length > 0 && (
          <div className="category-directory-footer">
            <span>END OF DIRECTORY</span>
            <span>{totalPapers} research papers in total</span>
          </div>
        )}
      </section>
    </div>
  );
}

export default Categories;