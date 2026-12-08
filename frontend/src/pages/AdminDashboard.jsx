import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api, { getAssetUrl } from "../api/axios";
import { CICS_PROGRAMS } from "../constants/academic";
import KeywordTagsInput from "../components/KeywordTagsInput";
import Pagination, { usePagination } from "../components/Pagination";
import ReviewQueue from "./ReviewQueue";
import {
  ArchiveIcon,
  CloseIcon,
  EditIcon,
  ExternalIcon,
  PlusIcon,
  TrashIcon,
} from "../components/Icons";

const emptyForm = {
  title: "",
  author: "",
  year: "",
  course: "",
  semester: "1st Semester",
  submissionType: "final",
  adviser: "",
  abstract: "",
  keywords: "",
  status: "approved",
};

function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("archive");
  const [papers, setPapers] = useState([]);
  const [semesterOptions, setSemesterOptions] = useState([
    "1st Semester",
    "2nd Semester",
    "Summer",
  ]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState("");

  const [search, setSearch] = useState("");
  const [programFilter, setProgramFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const [approvalSheetFile, setApprovalSheetFile] = useState(null);
  const [formMessage, setFormMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchPapers = async () => {
    setLoadingList(true);
    setListError("");
    try {
      const response = await api.get("/papers/admin/all");
      setPapers(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setListError("Failed to load the research archive.");
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    fetchPapers();
    api
      .get("/settings/academic")
      .then((res) => {
        if (
          Array.isArray(res.data?.semesters) &&
          res.data.semesters.length > 0
        ) {
          setSemesterOptions(res.data.semesters);
        }
      })
      .catch(() => {});
  }, []);

  const openCreateModal = () => {
    setEditingId(null);
    setFormData(emptyForm);
    setFile(null);
    setApprovalSheetFile(null);
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (paper) => {
    setEditingId(paper._id);
    setFormData({
      title: paper.title || "",
      author: paper.author || "",
      year: paper.year || "",
      course: paper.course || "",
      semester: paper.semester || "1st Semester",
      submissionType: paper.submissionType || "final",
      adviser: paper.adviser || "",
      abstract: paper.abstract || "",
      keywords: Array.isArray(paper.keywords)
        ? paper.keywords.join(", ")
        : "",
      status: paper.status || "approved",
    });
    setFile(null);
    setApprovalSheetFile(null);
    setFormError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setFormData(emptyForm);
    setFile(null);
    setApprovalSheetFile(null);
    setFormError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");
    setFormMessage("");

    if (!editingId && !file) {
      setFormError("Please attach a PDF file.");
      return;
    }

    setSubmitting(true);
    try {
      const data = new FormData();
      Object.entries(formData).forEach(([key, value]) => {
        data.append(key, value);
      });
      if (file) {
        data.append("file", file);
      }
      if (approvalSheetFile) {
        data.append("approvalSheet", approvalSheetFile);
      }

      if (editingId) {
        await api.put(`/papers/${editingId}`, data, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setFormMessage("Research paper updated successfully.");
      } else {
        await api.post("/papers", data, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setFormMessage("Research paper uploaded to the archive.");
      }

      closeModal();
      await fetchPapers();
    } catch (err) {
      setFormError(
        err.response?.data?.message ||
          "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (paper) => {
    const nextStatus = paper.status === "archived" ? "approved" : "archived";
    try {
      const response = await api.patch(`/papers/${paper._id}/status`, {
        status: nextStatus,
      });
      setPapers((prev) =>
        prev.map((item) =>
          item._id === paper._id ? response.data.paper : item
        )
      );
      setFormMessage(response.data.message);
    } catch (err) {
      window.alert(
        err.response?.data?.message || "Failed to update paper status."
      );
    }
  };

  const handleDelete = async (paperId, title) => {
    if (
      !window.confirm(
        `Remove "${title}" from the archive? This cannot be undone.`
      )
    ) {
      return;
    }

    try {
      await api.delete(`/papers/${paperId}`);
      setPapers((previous) =>
        previous.filter((paper) => paper._id !== paperId)
      );
      setFormMessage("Paper deleted.");
    } catch (err) {
      window.alert(
        err.response?.data?.message || "Failed to delete paper."
      );
    }
  };

  const filteredPapers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return papers.filter((paper) => {
      const matchesSearch =
        !q ||
        (paper.title || "").toLowerCase().includes(q) ||
        (paper.author || "").toLowerCase().includes(q) ||
        (Array.isArray(paper.keywords)
          ? paper.keywords.join(" ").toLowerCase().includes(q)
          : false);

      const matchesProgram =
        !programFilter ||
        String(paper.course || "").toUpperCase() === programFilter;

      const matchesStatus =
        !statusFilter || (paper.status || "approved") === statusFilter;

      return matchesSearch && matchesProgram && matchesStatus;
    });
  }, [papers, search, programFilter, statusFilter]);

  const {
    page,
    setPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems: paginatedPapers,
  } = usePagination(
    filteredPapers,
    10,
    `${search}|${programFilter}|${statusFilter}`
  );

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">Archive Management</span>
          <h2>Research Papers</h2>
          <p className="page-subtitle">
            Upload, edit, archive, and manage approved CICS research papers and PDFs.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={openCreateModal}
        >
          <PlusIcon size={17} />
          <span>Upload Research Paper</span>
        </button>
      </div>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${activeTab === "archive" ? "is-active" : ""}`}
          onClick={() => setActiveTab("archive")}
        >
          Archive List ({papers.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === "reviews" ? "is-active" : ""}`}
          onClick={() => setActiveTab("reviews")}
        >
          Pending Review Queue
        </button>
      </div>

      {activeTab === "reviews" ? (
        <ReviewQueue embedded onReviewed={fetchPapers} />
      ) : (
        <>

      {formMessage && (
        <div className="alert alert-success" role="status">
          <span>{formMessage}</span>
        </div>
      )}

      {listError && (
        <div className="alert alert-error" role="alert">
          <span>{listError}</span>
        </div>
      )}

      <section className="filter-toolbar">
        <div className="filter-row">
          <div className="field">
            <label htmlFor="admin-paper-search">Search Papers</label>
            <input
              id="admin-paper-search"
              className="input"
              type="search"
              placeholder="Title, author, or keyword..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="admin-paper-program">Program</label>
            <select
              id="admin-paper-program"
              className="select"
              value={programFilter}
              onChange={(e) => setProgramFilter(e.target.value)}
            >
              <option value="">All Programs</option>
              {CICS_PROGRAMS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.value}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="admin-paper-status">Status</label>
            <select
              id="admin-paper-status"
              className="select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="approved">Active</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          {(search || programFilter || statusFilter) && (
            <div style={{ display: "flex", alignItems: "flex-end" }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setSearch("");
                  setProgramFilter("");
                  setStatusFilter("");
                }}
              >
                Clear Filters
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="panel" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <strong>Archived Records</strong>
          <span className="badge badge-maroon">
            {filteredPapers.length} of {papers.length}
          </span>
        </div>

        {loadingList ? (
          <div style={{ padding: 24 }}>
            <p className="field-hint">Loading papers...</p>
          </div>
        ) : filteredPapers.length === 0 ? (
          <div className="empty-box" style={{ border: "none" }}>
            <h3>No papers found</h3>
            <p>Upload a research paper or clear your search filters.</p>
          </div>
        ) : (
          <>
            <div className="table-wrap desktop-table-only">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Author</th>
                    <th>Program</th>
                    <th>Year</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedPapers.map((paper) => {
                    const pdfUrl = getAssetUrl(paper.filePath);
                    const isArchived = paper.status === "archived";

                    return (
                      <tr key={paper._id}>
                        <td style={{ maxWidth: 340 }}>
                          <strong style={{ display: "block" }}>{paper.title}</strong>
                        </td>
                        <td>{paper.author}</td>
                        <td>
                          <span className="badge badge-maroon">
                            {paper.course}
                          </span>
                        </td>
                        <td>{paper.year}</td>
                        <td>
                          <span
                            className={`badge ${
                              isArchived ? "badge-gold" : "badge-success"
                            }`}
                          >
                            {isArchived ? "Archived" : "Active"}
                          </span>
                        </td>
                        <td>
                          <div className="table-actions">
                            {!isArchived && (
                              <Link
                                to={`/papers/${paper._id}`}
                                className="btn btn-secondary btn-sm"
                              >
                                Details
                              </Link>
                            )}
                            {pdfUrl && (
                              <a
                                href={pdfUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="icon-btn"
                                title="Open PDF"
                                aria-label={`Open PDF for ${paper.title}`}
                              >
                                <ExternalIcon size={15} />
                              </a>
                            )}
                            <button
                              type="button"
                              className="icon-btn"
                              title="Edit paper"
                              aria-label={`Edit ${paper.title}`}
                              onClick={() => openEditModal(paper)}
                            >
                              <EditIcon size={15} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              title={isArchived ? "Restore paper" : "Archive paper"}
                              aria-label={isArchived ? "Restore paper" : "Archive paper"}
                              onClick={() => handleToggleStatus(paper)}
                            >
                              <ArchiveIcon size={15} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn icon-btn-subtle"
                              title="Delete paper"
                              aria-label={`Delete ${paper.title}`}
                              onClick={() => handleDelete(paper._id, paper.title)}
                            >
                              <TrashIcon size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mobile-cards-list" style={{ padding: 12 }}>
              {paginatedPapers.map((paper) => {
                const pdfUrl = getAssetUrl(paper.filePath);
                const isArchived = paper.status === "archived";

                return (
                  <article className="mobile-data-card" key={`m-${paper._id}`}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <span className="badge badge-maroon">{paper.course}</span>
                        <span className="badge">{paper.year}</span>
                      </div>
                      <span
                        className={`badge ${
                          isArchived ? "badge-gold" : "badge-success"
                        }`}
                      >
                        {isArchived ? "Archived" : "Active"}
                      </span>
                    </div>

                    <strong>{paper.title}</strong>
                    <span className="field-hint">{paper.author}</span>

                    <div className="page-actions" style={{ marginTop: 4 }}>
                      {pdfUrl && (
                        <a
                          href={pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-secondary btn-sm"
                        >
                          PDF
                        </a>
                      )}
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openEditModal(paper)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleToggleStatus(paper)}
                      >
                        {isArchived ? "Restore" : "Archive"}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => handleDelete(paper._id, paper.title)}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>
      <Pagination
        page={page}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={pageSize}
        onPageChange={setPage}
        itemLabel="papers"
      />
      </>
      )}

      {modalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={editingId ? "Edit research paper" : "Upload research paper"}>
          <div className="modal-dialog">
            <div className="modal-head">
              <h3>{editingId ? "Edit Research Paper" : "Upload Research Paper"}</h3>
              <button
                type="button"
                className="icon-btn"
                onClick={closeModal}
                aria-label="Close dialog"
              >
                <CloseIcon size={18} />
              </button>
            </div>

            <div className="modal-body">
              {formError && (
                <div className="alert alert-error" style={{ marginBottom: 14 }}>
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div className="form-grid">
                  <div className="field" style={{ gridColumn: "1 / -1" }}>
                    <label htmlFor="paper-title">Research Title</label>
                    <input
                      id="paper-title"
                      className="input"
                      type="text"
                      value={formData.title}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, title: e.target.value }))
                      }
                      required
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="paper-author">Author(s)</label>
                    <input
                      id="paper-author"
                      className="input"
                      type="text"
                      value={formData.author}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, author: e.target.value }))
                      }
                      required
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="paper-adviser">Adviser</label>
                    <input
                      id="paper-adviser"
                      className="input"
                      type="text"
                      value={formData.adviser}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, adviser: e.target.value }))
                      }
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="paper-year">Publication Year</label>
                    <input
                      id="paper-year"
                      className="input"
                      type="number"
                      min="1990"
                      max={new Date().getFullYear() + 1}
                      value={formData.year}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, year: e.target.value }))
                      }
                      required
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="paper-course">CICS Program</label>
                    <select
                      id="paper-course"
                      className="select"
                      value={formData.course}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, course: e.target.value }))
                      }
                      required
                    >
                      <option value="">Select program</option>
                      {formData.course &&
                        !CICS_PROGRAMS.some((p) => p.value === formData.course) && (
                          <option value={formData.course}>
                            Legacy: {formData.course}
                          </option>
                        )}
                      {CICS_PROGRAMS.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="paper-semester">Semester</label>
                    <select
                      id="paper-semester"
                      className="select"
                      value={formData.semester}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          semester: e.target.value,
                        }))
                      }
                    >
                      {semesterOptions.map((sem) => (
                        <option key={sem} value={sem}>
                          {sem}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="paper-stage">Submission Stage</label>
                    <select
                      id="paper-stage"
                      className="select"
                      value={formData.submissionType}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          submissionType: e.target.value,
                        }))
                      }
                    >
                      <option value="final">Final Defended Study</option>
                      <option value="proposal">Research Proposal</option>
                    </select>
                  </div>

                  {editingId && (
                    <div className="field">
                      <label htmlFor="paper-status">Status</label>
                      <select
                        id="paper-status"
                        className="select"
                        value={formData.status}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, status: e.target.value }))
                        }
                      >
                        <option value="approved">Active (Approved)</option>
                        <option value="archived">Archived</option>
                      </select>
                    </div>
                  )}

                  <div className="field">
                    <label htmlFor="paper-file">
                      PDF Document {editingId ? "(optional replacement)" : ""}
                    </label>
                    <input
                      id="paper-file"
                      type="file"
                      accept="application/pdf"
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                      required={!editingId}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="paper-approval-sheet">
                      Approval Sheet (Optional PDF/Image)
                    </label>
                    <input
                      id="paper-approval-sheet"
                      type="file"
                      accept="application/pdf,image/png,image/jpeg,image/webp"
                      onChange={(e) =>
                        setApprovalSheetFile(e.target.files?.[0] || null)
                      }
                    />
                  </div>
                </div>

                <KeywordTagsInput
                  id="paper-keywords"
                  label="Keywords"
                  value={formData.keywords}
                  onChange={(nextKeywords) =>
                    setFormData((prev) => ({
                      ...prev,
                      keywords: nextKeywords,
                    }))
                  }
                />

                <div className="field">
                  <label htmlFor="paper-abstract">Abstract</label>
                  <textarea
                    id="paper-abstract"
                    className="textarea"
                    rows={4}
                    value={formData.abstract}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, abstract: e.target.value }))
                    }
                    required
                  />
                </div>

                <div className="form-actions">
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting
                      ? "Saving..."
                      : editingId
                      ? "Save Changes"
                      : "Upload Paper"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={closeModal}
                    disabled={submitting}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
