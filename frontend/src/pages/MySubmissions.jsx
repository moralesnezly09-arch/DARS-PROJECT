import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { getAssetUrl } from "../api/axios";
import Pagination, { usePagination } from "../components/Pagination";

function statusBadgeClass(status) {
  if (status === "approved") return "badge-success";
  if (status === "declined") return "badge-danger";
  if (status === "archived") return "badge-gold";
  return "badge-maroon";
}

function MySubmissions() {
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/papers/my-submissions")
      .then((res) => setPapers(Array.isArray(res.data) ? res.data : []))
      .catch((err) =>
        setError(err.response?.data?.message || "Unable to load your submissions.")
      )
      .finally(() => setLoading(false));
  }, []);

  const {
    page,
    setPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems: paginatedPapers,
  } = usePagination(papers, 8);

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">Student Submissions</span>
          <h2>My Research Submissions</h2>
          <p className="page-subtitle">
            Track the approval status, approval sheet attachment, and reviewer feedback for papers you submitted.
          </p>
        </div>

        <Link to="/submit-paper" className="btn btn-primary btn-sm">
          + Submit Paper
        </Link>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="panel">
          <p className="field-hint">Loading your submissions...</p>
        </div>
      ) : papers.length === 0 ? (
        <div className="empty-box">
          <h3>No submissions yet</h3>
          <p>
            Submit your defended research paper along with your signed Approval Sheet for admin or faculty review.
          </p>
          <Link to="/submit-paper" className="btn btn-primary">
            Submit Research Paper
          </Link>
        </div>
      ) : (
        <div className="page-stack">
          {paginatedPapers.map((paper) => {
            const pdfUrl = getAssetUrl(paper.filePath);
            const sheetUrl = getAssetUrl(paper.approvalSheetPath);

            return (
              <article className="panel" key={paper._id} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <span className="badge badge-maroon">{paper.course}</span>
                    <span className="badge">{paper.year}</span>
                    <span className="badge">{paper.semester || "1st Semester"}</span>
                    <span className="badge">
                      {paper.submissionType === "proposal" ? "Proposal" : "Final / Defended"}
                    </span>
                  </div>

                  <span className={`badge ${statusBadgeClass(paper.status)}`}>
                    {paper.status.toUpperCase()}
                  </span>
                </div>

                <h3 style={{ fontFamily: "var(--font-serif)", fontSize: "1.12rem" }}>
                  {paper.title}
                </h3>

                <p className="field-hint">
                  Authors: {paper.author}
                  {paper.adviser ? ` · Adviser: ${paper.adviser}` : ""}
                </p>

                {paper.reviewRemarks && (
                  <div
                    className={`alert ${
                      paper.status === "declined" ? "alert-error" : "alert-success"
                    }`}
                  >
                    <span>
                      <strong>Reviewer Remarks:</strong> {paper.reviewRemarks}
                    </span>
                  </div>
                )}

                <div className="page-actions">
                  <Link
                    to={`/papers/${paper._id}`}
                    className="btn btn-secondary btn-sm"
                  >
                    View Details
                  </Link>
                  {pdfUrl && (
                    <a
                      href={pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary btn-sm"
                    >
                      Research PDF
                    </a>
                  )}
                  {sheetUrl && (
                    <a
                      href={sheetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary btn-sm"
                    >
                      Approval Sheet
                    </a>
                  )}
                </div>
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
    </div>
  );
}

export default MySubmissions;
