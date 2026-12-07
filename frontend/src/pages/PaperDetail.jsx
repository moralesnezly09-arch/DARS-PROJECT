import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api, { getAssetUrl } from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getProgramLabel } from "../constants/academic";
import {
  CloseIcon,
  DownloadIcon,
  ExternalIcon,
  StarIcon,
} from "../components/Icons";

function PaperDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [paper, setPaper] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [bookmarkLoading, setBookmarkLoading] = useState(false);
  const [fullscreenPdf, setFullscreenPdf] = useState(false);

  useEffect(() => {
    let mounted = true;

    const fetchPaper = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await api.get(`/papers/${id}`);
        if (mounted) setPaper(response.data);
      } catch (err) {
        if (mounted) {
          setError(
            err.response?.data?.message ||
              "Unable to load this research paper."
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchPaper();
    return () => {
      mounted = false;
    };
  }, [id]);

  useEffect(() => {
    if (!fullscreenPdf) return;
    const onEscape = (event) => {
      if (event.key === "Escape") setFullscreenPdf(false);
    };
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [fullscreenPdf]);

  const handleBookmark = async () => {
    if (!paper || bookmarkLoading) return;

    try {
      setBookmarkLoading(true);
      const response = await api.post(`/bookmarks/${id}`);
      setPaper((prev) => ({
        ...prev,
        isBookmarked: Boolean(response.data.isBookmarked),
      }));
      showToast(
        response.data.isBookmarked ? "Saved to Bookmarks" : "Removed from Bookmarks",
        response.data.isBookmarked ? "success" : "info"
      );
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          "Unable to update bookmark. Please try again.",
        "error"
      );
    } finally {
      setBookmarkLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="panel">
        <p className="field-hint">Loading research paper details...</p>
      </div>
    );
  }

  if (error || !paper) {
    return (
      <div className="empty-box">
        <h3>Research Paper Not Found</h3>
        <p>{error || "The requested paper could not be found."}</p>
        <Link to="/papers" className="btn btn-primary">
          Back to Research Papers
        </Link>
      </div>
    );
  }

  const documentUrl = getAssetUrl(paper.filePath);
  const approvalSheetUrl = paper.approvalSheetPath
    ? getAssetUrl(paper.approvalSheetPath)
    : "";
  const canViewApprovalSheet = Boolean(
    approvalSheetUrl &&
      (user?.role === "admin" ||
        user?.role === "faculty" ||
        String(paper.uploadedBy?._id || paper.uploadedBy || "") ===
          String(user?._id || user?.id || ""))
  );
  const keywords = Array.isArray(paper.keywords)
    ? paper.keywords.filter(Boolean)
    : typeof paper.keywords === "string"
    ? paper.keywords
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean)
    : [];

  const relatedPapers = Array.isArray(paper.relatedPapers)
    ? paper.relatedPapers
    : [];

  return (
    <div className="page-stack">
      <div>
        <Link to="/papers" className="btn-link">
          ← Back to Research Papers
        </Link>
      </div>

      <section className="paper-detail-header">
        <div className="paper-detail-title-row">
          <div style={{ minWidth: 0 }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 6 }}>
              <span className="page-eyebrow" style={{ marginBottom: 0 }}>
                {getProgramLabel(paper.course) || "CICS Research Paper"}
              </span>
              {paper.submissionType && (
                <span className="badge badge-gold">
                  {paper.submissionType === "final" ? "Final Defended" : "Proposal"}
                </span>
              )}
              {paper.status && paper.status !== "approved" && (
                <span
                  className={`badge ${
                    paper.status === "declined"
                      ? "badge-danger"
                      : "badge-maroon"
                  }`}
                >
                  {paper.status}
                </span>
              )}
            </div>
            <h1>{paper.title}</h1>
          </div>

          <button
            type="button"
            className={`btn ${
              paper.isBookmarked ? "btn-primary" : "btn-secondary"
            }`}
            onClick={handleBookmark}
            disabled={bookmarkLoading}
          >
            <StarIcon size={17} filled={Boolean(paper.isBookmarked)} />
            <span>{paper.isBookmarked ? "Bookmarked" : "Bookmark"}</span>
          </button>
        </div>

        <div className="paper-meta-grid">
          <div className="paper-meta-cell">
            <span>Author(s)</span>
            <strong>{paper.author || "Not specified"}</strong>
          </div>
          <div className="paper-meta-cell">
            <span>Program</span>
            <strong>{paper.course || "Not specified"}</strong>
          </div>
          <div className="paper-meta-cell">
            <span>Year</span>
            <strong>{paper.year || "Not specified"}</strong>
          </div>
          <div className="paper-meta-cell">
            <span>Semester</span>
            <strong>{paper.semester || "1st Semester"}</strong>
          </div>
          <div className="paper-meta-cell">
            <span>Adviser</span>
            <strong>{paper.adviser || "Not specified"}</strong>
          </div>
        </div>
        {canViewApprovalSheet && (
          <div style={{ marginTop: 14, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <a
              href={approvalSheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm"
            >
              <ExternalIcon size={15} />
              <span>View Signed Approval Sheet</span>
            </a>
            {paper.reviewRemarks && (
              <span className="field-hint">
                Reviewer note: {paper.reviewRemarks}
              </span>
            )}
          </div>
        )}
      </section>

      {keywords.length > 0 && (
        <section className="panel">
          <div className="panel-header" style={{ marginBottom: 10 }}>
            <h3>Keywords</h3>
          </div>
          <div className="paper-card-keywords">
            {keywords.map((keyword, idx) => (
              <span className="badge badge-maroon" key={`${keyword}-${idx}`}>
                {keyword}
              </span>
            ))}
          </div>
        </section>
      )}

      <section className="panel">
        <div className="panel-header" style={{ marginBottom: 10 }}>
          <h3>Abstract</h3>
        </div>
        <p style={{ margin: 0, whiteSpace: "pre-line", lineHeight: 1.7 }}>
          {paper.abstract || "No abstract available for this study."}
        </p>
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Full-Text PDF Document</h3>
            <p>
              Preview the paper below, expand to full screen, or download it for offline reading.
            </p>
          </div>

          {documentUrl && (
            <div className="page-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setFullscreenPdf(true)}
              >
                Full Screen
              </button>

              <a
                href={documentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
              >
                <ExternalIcon size={16} />
                <span>Open PDF</span>
              </a>

              <a
                href={documentUrl}
                download
                className="btn btn-primary btn-sm"
              >
                <DownloadIcon size={16} />
                <span>Download</span>
              </a>
            </div>
          )}
        </div>

        {documentUrl ? (
          <div
            className={`pdf-frame-wrap ${
              fullscreenPdf ? "is-fullscreen" : ""
            }`}
          >
            {fullscreenPdf && (
              <div className="pdf-fullscreen-bar">
                <strong style={{ fontSize: "0.92rem" }}>{paper.title}</strong>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setFullscreenPdf(false)}
                >
                  <CloseIcon size={15} />
                  <span>Exit Full Screen</span>
                </button>
              </div>
            )}
            <iframe
              src={`${documentUrl}#toolbar=1&navpanes=0`}
              title={`Preview of ${paper.title}`}
              className="pdf-frame"
            />
          </div>
        ) : (
          <p className="field-hint">No PDF file attached to this paper.</p>
        )}
      </section>

      {relatedPapers.length > 0 && (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>AI Related Studies</h3>
              <p>
                Automatically identified CICS studies matched by title, abstract, and keywords.
              </p>
            </div>
          </div>

          <div className="inbox-list">
            {relatedPapers.map((rel) => (
              <Link
                key={rel._id}
                to={`/papers/${rel._id}`}
                className="inbox-item"
                style={{ paddingLeft: 4, paddingRight: 4 }}
              >
                <div className="inbox-item-body">
                  <div className="inbox-item-top">
                    <strong>{rel.title}</strong>
                    <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                      {typeof rel.similarityScore === "number" && (
                        <span className="badge badge-gold">
                          {rel.similarityScore}% match
                        </span>
                      )}
                      <span className="badge">{rel.course}</span>
                    </div>
                  </div>
                  <p className="inbox-item-preview">
                    {rel.author} {rel.year ? `· ${rel.year}` : ""}
                  </p>
                  {Array.isArray(rel.matchedTopics) && rel.matchedTopics.length > 0 && (
                    <div className="paper-card-keywords" style={{ marginTop: 6 }}>
                      {rel.matchedTopics.map((topic) => (
                        <span key={topic} className="badge badge-maroon">
                          {topic}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default PaperDetail;
