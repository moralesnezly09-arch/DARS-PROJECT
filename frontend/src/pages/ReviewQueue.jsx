import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { getAssetUrl } from "../api/axios";
import Pagination, { usePagination } from "../components/Pagination";
import { CloseIcon, ExternalIcon } from "../components/Icons";

function ReviewQueue({ embedded = false, onReviewed }) {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const [activePaper, setActivePaper] = useState(null);
  const [remarks, setRemarks] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState("");

  const loadQueue = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await api.get("/papers/review/queue");
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load research review queue."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQueue();
  }, []);

  const openReviewModal = (paper) => {
    setActivePaper(paper);
    setRemarks(paper.reviewRemarks || "");
    setModalError("");
  };

  const handleReviewAction = async (action) => {
    if (!activePaper) return;
    if (action === "decline" && !remarks.trim()) {
      setModalError(
        "Please enter remarks explaining why this submission is being declined."
      );
      return;
    }

    try {
      setSubmitting(true);
      setModalError("");
      const res = await api.patch(`/papers/${activePaper._id}/review`, {
        action,
        remarks: remarks.trim(),
      });
      setFeedback(
        res.data?.message ||
          (action === "approve" ? "Submission approved." : "Submission declined.")
      );
      setActivePaper(null);
      setRemarks("");
      await loadQueue();
      if (onReviewed) onReviewed();
    } catch (err) {
      setModalError(
        err.response?.data?.message || "Unable to submit review decision."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const filteredItems =
    filter === "all" ? items : items.filter((item) => item.status === filter);

  const pendingCount = items.filter((i) => i.status === "pending").length;

  const {
    page,
    setPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems,
  } = usePagination(filteredItems, 8, filter);

  return (
    <div className={embedded ? "" : "page-stack"}>
      {!embedded && (
        <div className="page-header">
          <div>
            <span className="page-eyebrow">CICS Research Review</span>
            <h2>Paper Review Queue</h2>
            <p className="page-subtitle">
              Verify signed Approval Sheets, check AI duplicate detection alerts, and approve or decline student submissions.
            </p>
          </div>
          <span className="badge badge-maroon">{pendingCount} pending</span>
        </div>
      )}

      {feedback && (
        <div className="alert alert-success" role="status">
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <div className="tabs-bar" style={{ marginBottom: 14 }}>
        {[
          { key: "pending", label: `Pending (${pendingCount})` },
          { key: "approved", label: "Approved" },
          { key: "declined", label: "Declined" },
          { key: "all", label: "All Submissions" },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`tab-btn ${filter === tab.key ? "is-active" : ""}`}
            onClick={() => setFilter(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="panel">
          <p className="field-hint">Loading review queue...</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="empty-box">
          <h3>No {filter === "all" ? "" : filter} submissions</h3>
          <p>There are no research submissions matching this status right now.</p>
        </div>
      ) : (
        <div className="page-stack" style={{ gap: 14 }}>
          {paginatedItems.map((paper) => {
            const pdfUrl = getAssetUrl(paper.filePath);
            const sheetUrl = paper.approvalSheetPath
              ? getAssetUrl(paper.approvalSheetPath)
              : "";
            const isDup = Boolean(paper.duplicateCheck?.isDuplicate);

            return (
              <article key={paper._id} className="panel">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: 12,
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        display: "flex",
                        gap: 8,
                        flexWrap: "wrap",
                        alignItems: "center",
                        marginBottom: 6,
                      }}
                    >
                      <span className="badge badge-maroon">{paper.course}</span>
                      <span className="badge badge-gold">
                        {paper.submissionType === "final"
                          ? "Final Defended"
                          : "Proposal"}
                      </span>
                      <span
                        className={`badge ${
                          paper.status === "approved"
                            ? "badge-success"
                            : paper.status === "declined"
                            ? "badge-danger"
                            : ""
                        }`}
                      >
                        {paper.status}
                      </span>
                      {paper.semester && (
                        <span className="field-hint">
                          {paper.year} · {paper.semester}
                        </span>
                      )}
                    </div>

                    <h3 style={{ margin: "0 0 6px", fontSize: "1.06rem" }}>
                      {paper.title}
                    </h3>
                    <p className="field-hint" style={{ margin: "0 0 8px" }}>
                      <strong>Author(s):</strong> {paper.author}
                      {paper.uploadedBy?.name &&
                        ` · Submitted by ${paper.uploadedBy.name}${
                          paper.uploadedBy.studentId
                            ? ` (${paper.uploadedBy.studentId})`
                            : ""
                        }`}
                    </p>
                    {paper.abstract && (
                      <p
                        style={{
                          margin: 0,
                          fontSize: "0.9rem",
                          color: "var(--text-secondary)",
                          lineHeight: 1.55,
                        }}
                      >
                        {paper.abstract.length > 260
                          ? `${paper.abstract.slice(0, 260)}...`
                          : paper.abstract}
                      </p>
                    )}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: 8,
                      flexWrap: "wrap",
                      alignItems: "center",
                    }}
                  >
                    {pdfUrl && (
                      <a
                        href={pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm"
                      >
                        <ExternalIcon size={14} />
                        <span>View PDF</span>
                      </a>
                    )}
                    {sheetUrl ? (
                      <a
                        href={sheetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm"
                      >
                        <ExternalIcon size={14} />
                        <span>Approval Sheet</span>
                      </a>
                    ) : paper.submissionType === "final" ? (
                      <span className="badge badge-danger">
                        Missing Approval Sheet
                      </span>
                    ) : null}

                    {paper.status === "pending" && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => openReviewModal(paper)}
                      >
                        Review & Decide
                      </button>
                    )}

                    {paper.status === "approved" && (
                      <Link
                        to={`/papers/${paper._id}`}
                        className="btn btn-secondary btn-sm"
                      >
                        Open Study
                      </Link>
                    )}
                  </div>
                </div>

                {paper.status === "pending" && isDup && (
                  <div
                    className="alert alert-error"
                    style={{ marginTop: 12, marginBottom: 0 }}
                    role="alert"
                  >
                    <span>
                      <strong>AI Duplicate Alert:</strong>{" "}
                      {paper.duplicateCheck.reason}
                      {paper.duplicateCheck.conflictPaper?.title
                        ? ` Existing approved paper: "${paper.duplicateCheck.conflictPaper.title}" (${paper.duplicateCheck.conflictPaper.year || ""}).`
                        : ""}
                    </span>
                  </div>
                )}

                {paper.reviewRemarks && (
                  <div
                    style={{
                      marginTop: 10,
                      paddingTop: 10,
                      borderTop: "1px solid var(--border-subtle)",
                      fontSize: "0.86rem",
                      color: "var(--text-secondary)",
                    }}
                  >
                    <strong>Reviewer Remarks:</strong> {paper.reviewRemarks}
                    {paper.reviewedBy?.name ? ` — ${paper.reviewedBy.name}` : ""}
                  </div>
                )}
              </article>
            );
          })}

          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={setPage}
            itemLabel="submissions"
          />
        </div>
      )}

      {activePaper && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-dialog">
            <div className="modal-head">
              <h3>Review Submission</h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setActivePaper(null)}
                aria-label="Close review dialog"
              >
                <CloseIcon size={18} />
              </button>
            </div>

            <div className="modal-body">
              <p style={{ margin: "0 0 8px", fontWeight: 600 }}>
                {activePaper.title}
              </p>
              <p className="field-hint" style={{ margin: "0 0 14px" }}>
                {activePaper.course} ·{" "}
                {activePaper.submissionType === "final"
                  ? "Final Defended Study"
                  : "Proposal"}{" "}
                · {activePaper.author}
              </p>

              {activePaper.duplicateCheck?.isDuplicate && (
                <div className="alert alert-error" role="alert">
                  <span>
                    <strong>Duplicate Detected:</strong>{" "}
                    {activePaper.duplicateCheck.reason}. Approving a duplicate
                    study is blocked.
                  </span>
                </div>
              )}

              {modalError && (
                <div className="alert alert-error" role="alert">
                  <span>{modalError}</span>
                </div>
              )}

              <div className="field" style={{ marginBottom: 16 }}>
                <label htmlFor="review-remarks">
                  Reviewer Remarks (Required if declining)
                </label>
                <textarea
                  id="review-remarks"
                  className="textarea"
                  rows={4}
                  placeholder="Provide feedback on the approval sheet, methodology, or reasons for decline..."
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                />
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setActivePaper(null)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-danger-outline"
                  onClick={() => handleReviewAction("decline")}
                  disabled={submitting}
                >
                  {submitting ? "Processing..." : "Decline Submission"}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleReviewAction("approve")}
                  disabled={
                    submitting ||
                    Boolean(activePaper.duplicateCheck?.isDuplicate) ||
                    (activePaper.submissionType === "final" &&
                      !activePaper.approvalSheetPath)
                  }
                >
                  {submitting ? "Processing..." : "Approve & Publish"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ReviewQueue;
