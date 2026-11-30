
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "https://dars-backend-yooh.onrender.com";

function PaperDetail() {
  const { id } = useParams();

  const [paper, setPaper] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [bookmarkLoading, setBookmarkLoading] = useState(false);

  useEffect(() => {
    const fetchPaper = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(`/papers/${id}`);
        setPaper(response.data);
      } catch (err) {
        console.error("Error fetching paper:", err);

        setError(
          err.response?.data?.message ||
            "Unable to load this research paper. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchPaper();
  }, [id]);

  const handleBookmark = async () => {
    if (!paper || bookmarkLoading) return;

    try {
      setBookmarkLoading(true);

      await api.post(`/bookmarks/${id}`);

      setPaper((previous) => ({
        ...previous,
        isBookmarked: !previous.isBookmarked,
      }));
    } catch (err) {
      console.error("Bookmark error:", err);

      window.alert(
        err.response?.data?.message ||
          "Unable to update bookmark. Please try again."
      );
    } finally {
      setBookmarkLoading(false);
    }
  };

  const getDocumentUrl = () => {
    if (!paper?.filePath) return "";

    if (paper.filePath.startsWith("http")) {
      return paper.filePath;
    }

    return `${API_BASE_URL.replace(/\/$/, "")}/${paper.filePath.replace(
      /^\//,
      ""
    )}`;
  };

  if (loading) {
    return (
      <div className="page paper-detail-page">
        <div className="paper-detail-state">
          <div className="paper-detail-loader"></div>
          <p>Loading research details...</p>
        </div>
      </div>
    );
  }

  if (error || !paper) {
    return (
      <div className="page paper-detail-page">
        <div className="paper-detail-state paper-detail-error">
          <div className="paper-error-icon">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v5" />
              <path d="M12 16.5h.01" />
            </svg>
          </div>

          <h2>Research Paper Not Found</h2>
          <p>{error || "The research paper may have been removed."}</p>

          <Link to="/search" className="paper-detail-primary-link">
            Back to Research Archive
          </Link>
        </div>
      </div>
    );
  }

  const documentUrl = getDocumentUrl();

  const keywords = Array.isArray(paper.keywords)
    ? paper.keywords
    : typeof paper.keywords === "string"
      ? paper.keywords
          .split(",")
          .map((keyword) => keyword.trim())
          .filter(Boolean)
      : [];

  const relatedPapers = Array.isArray(paper.relatedPapers)
    ? paper.relatedPapers
    : [];

  return (
    <div className="page paper-detail-page">
      <Link to="/search" className="paper-back-link">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m15 18-6-6 6-6" />
        </svg>

        <span>Back to Research Archive</span>
      </Link>

      <main className="paper-detail-content">
        {/* Research title and author */}
        <section className="paper-title-section">
          <div className="paper-title-content">
            <span className="paper-detail-eyebrow">
              RESEARCH PAPER
            </span>

            <h1 className="paper-detail-title">{paper.title}</h1>

            <p className="paper-detail-author">
              <span>By</span> {paper.author || "Unknown Author"}
            </p>
          </div>
        </section>

        {/* Research information and bookmark */}
        <section className="paper-information-section">
          <div className="paper-information-heading">
            <div>
              <span className="paper-section-kicker">OVERVIEW</span>
              <h2>Research Information</h2>
            </div>

            <button
              type="button"
              className={`paper-star-button ${
                paper.isBookmarked ? "is-bookmarked" : ""
              }`}
              onClick={handleBookmark}
              disabled={bookmarkLoading}
              aria-label={
                paper.isBookmarked
                  ? "Remove from bookmarks"
                  : "Add to bookmarks"
              }
              title={
                paper.isBookmarked
                  ? "Remove bookmark"
                  : "Add to bookmarks"
              }
            >
              <svg
                viewBox="0 0 24 24"
                fill={paper.isBookmarked ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m12 3 2.75 5.58 6.16.9-4.45 4.34 1.05 6.13L12 17.06l-5.51 2.9 1.05-6.14L3.1 9.48l6.15-.9L12 3Z" />
              </svg>
            </button>
          </div>

          <div className="paper-information-grid">
            <div className="paper-information-item">
              <span className="paper-information-label">YEAR</span>
              <span className="paper-information-value">
                {paper.year || "Not specified"}
              </span>
            </div>

            <div className="paper-information-item">
              <span className="paper-information-label">PROGRAM</span>
              <span className="paper-information-value">
                {paper.course || "Not specified"}
              </span>
            </div>

            <div className="paper-information-item paper-adviser-item">
              <span className="paper-information-label">ADVISER</span>
              <span className="paper-information-value">
                {paper.adviser || "Not specified"}
              </span>
            </div>
          </div>
        </section>

        {/* Keywords */}
        {keywords.length > 0 && (
          <section className="paper-detail-section paper-keywords-section">
            <div className="paper-section-heading">
              <span className="paper-section-kicker">TOPICS</span>
              <h2>Keywords</h2>
            </div>

            <div className="paper-keyword-list">
              {keywords.map((keyword, index) => (
                <span
                  className="paper-keyword"
                  key={`${keyword}-${index}`}
                >
                  {keyword}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Abstract */}
        <section className="paper-detail-section paper-abstract-section">
          <div className="paper-section-heading">
            <span className="paper-section-kicker">
              ABOUT THE STUDY
            </span>
            <h2>Abstract</h2>
          </div>

          <div className="paper-abstract-content">
            <p>
              {paper.abstract ||
                "No abstract available for this research paper."}
            </p>
          </div>
        </section>

        {/* Research document */}
        <section className="paper-detail-section paper-document-section">
          <div className="paper-section-heading">
            <span className="paper-section-kicker">FULL TEXT</span>
            <h2>Research Document</h2>
            <p className="paper-section-description">
              View or download the complete research paper.
            </p>
          </div>

          {paper.filePath ? (
            <>
              <div className="paper-document-card">
                <div className="paper-document-file">
                  <div className="paper-document-icon">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
                      <path d="M14 2v6h6" />
                      <path d="M8 13h8M8 17h8" />
                    </svg>
                  </div>

                  <div className="paper-document-info">
                    <strong>Research Paper</strong>
                    <span>PDF Document</span>
                  </div>
                </div>

                <div className="paper-document-actions">
                  <a
                    href={documentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="paper-open-button"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M14 3h7v7" />
                      <path d="M10 14 21 3" />
                      <path d="M19 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h6" />
                    </svg>
                    Open Document
                  </a>

                  <a
                    href={documentUrl}
                    download
                    className="paper-download-button"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <path d="m7 10 5 5 5-5" />
                      <path d="M12 15V3" />
                    </svg>
                    Download
                  </a>
                </div>
              </div>

              <div className="paper-preview-container">
                <div className="paper-preview-heading">
                  <div>
                    <strong>Document Preview</strong>
                    <span>Read the research paper below</span>
                  </div>

                  <span className="paper-preview-format">PDF</span>
                </div>

                <iframe
                  src={`${documentUrl}#toolbar=1&navpanes=0`}
                  title={`Preview of ${paper.title}`}
                  className="pdf-preview-frame"
                />
              </div>
            </>
          ) : (
            <div className="paper-document-unavailable">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                aria-hidden="true"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
                <path d="M14 2v6h6" />
                <path d="M8 13h8M8 17h5" />
              </svg>

              <p>No research document has been uploaded.</p>
            </div>
          )}
        </section>

        {/* Related research */}
        {relatedPapers.length > 0 && (
          <section className="paper-detail-section related-papers">
            <div className="paper-section-heading">
              <span className="paper-section-kicker">
                KEEP EXPLORING
              </span>
              <h2>Related Research</h2>
            </div>

            <div className="related-papers-list">
              {relatedPapers.map((relatedPaper) => (
                <Link
                  to={`/papers/${relatedPaper._id}`}
                  className="related-paper-card"
                  key={relatedPaper._id}
                >
                  <div className="related-paper-content">
                    <span className="related-paper-category">
                      {relatedPaper.course || "Research Paper"}
                    </span>

                    <h3>{relatedPaper.title}</h3>

                    <p>
                      {relatedPaper.author || "Unknown Author"}
                      {relatedPaper.year
                        ? ` · ${relatedPaper.year}`
                        : ""}
                    </p>
                  </div>

                  <svg
                    className="related-paper-arrow"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default PaperDetail;