import { useEffect, useState } from "react";
import api from "../api/axios";
import { CICS_PROGRAMS } from "../constants/academic";
import Pagination, { usePagination } from "../components/Pagination";
import UserAvatar from "../components/UserAvatar";
import { CloseIcon, PlusIcon, TrashIcon } from "../components/Icons";

const INITIAL_FORM = {
  name: "",
  email: "",
  contactNumber: "",
  academicRank: "",
  birthday: "",
  program: "CICS",
  password: "",
  isAuthorizedReviewer: true,
};

function FacultyManagement() {
  const [facultyList, setFacultyList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const loadFaculty = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await api.get("/users/faculty");
      setFacultyList(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load faculty accounts."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFaculty();
  }, []);

  const {
    page,
    setPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems: paginatedFaculty,
  } = usePagination(facultyList, 10);

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError("");
    setFeedback("");

    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.contactNumber.trim() ||
      !form.academicRank.trim() ||
      !form.birthday ||
      !form.password
    ) {
      setFormError("Please complete all required faculty details.");
      return;
    }

    if (form.password.length < 8) {
      setFormError("Temporary password must be at least 8 characters long.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.post("/users/faculty", form);
      setFeedback(res.data?.message || "Faculty account created.");
      setShowModal(false);
      setForm(INITIAL_FORM);
      await loadFaculty();
    } catch (err) {
      setFormError(
        err.response?.data?.message || "Unable to create faculty account."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleAuthorization = async (fac) => {
    try {
      setFeedback("");
      const res = await api.patch(`/users/faculty/${fac._id}/authorize`, {
        isAuthorizedReviewer: !fac.isAuthorizedReviewer,
      });
      setFeedback(res.data?.message || "Authorization updated.");
      setFacultyList((prev) =>
        prev.map((item) =>
          item._id === fac._id
            ? {
                ...item,
                isAuthorizedReviewer: !fac.isAuthorizedReviewer,
              }
            : item
        )
      );
    } catch (err) {
      window.alert(
        err.response?.data?.message || "Unable to update authorization."
      );
    }
  };

  const handleDelete = async (fac) => {
    if (!window.confirm(`Remove faculty account for ${fac.name}?`)) return;
    try {
      const res = await api.delete(`/users/faculty/${fac._id}`);
      setFeedback(res.data?.message || "Faculty account removed.");
      setFacultyList((prev) => prev.filter((item) => item._id !== fac._id));
    } catch (err) {
      window.alert(
        err.response?.data?.message || "Unable to remove faculty account."
      );
    }
  };

  const handleDemoteToStudent = async (fac) => {
    if (!window.confirm(`Change ${fac.name}'s role back to Student?`)) return;
    try {
      setFeedback("");
      const res = await api.patch(`/users/${fac._id}/role`, {
        role: "student",
      });
      setFeedback(res.data?.message || `${fac.name} is now registered as Student.`);
      setFacultyList((prev) => prev.filter((item) => item._id !== fac._id));
    } catch (err) {
      window.alert(
        err.response?.data?.message || "Unable to change role to student."
      );
    }
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">CICS Administration</span>
          <h2>Faculty & Reviewers</h2>
          <p className="page-subtitle">
            Manage CICS faculty accounts, academic ranks, and authorized research paper reviewers.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setForm(INITIAL_FORM);
            setFormError("");
            setShowModal(true);
          }}
        >
          <PlusIcon size={17} />
          <span>Add Faculty Account</span>
        </button>
      </div>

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

      {loading ? (
        <div className="panel">
          <p className="field-hint">Loading CICS faculty...</p>
        </div>
      ) : facultyList.length === 0 ? (
        <div className="empty-box">
          <h3>No faculty accounts yet</h3>
          <p>
            Create a CICS faculty account to assign research reviewers and colloquium panelists.
          </p>
        </div>
      ) : (
        <div className="panel" style={{ padding: 0, overflow: "hidden" }}>
          <div className="desktop-table-only table-wrap" style={{ border: "none" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name & Email</th>
                  <th>Academic Rank</th>
                  <th>Contact Number</th>
                  <th>Birthday</th>
                  <th>Reviewer Access</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedFaculty.map((fac) => (
                  <tr key={fac._id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <UserAvatar
                          name={fac.name}
                          profilePicture={fac.profilePicture}
                          size={36}
                        />
                        <div>
                          <strong>{fac.name}</strong>
                          <div className="field-hint">{fac.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>{fac.academicRank || "—"}</td>
                    <td>{fac.contactNumber || "—"}</td>
                    <td>{fac.birthday || "—"}</td>
                    <td>
                      <span
                        className={`badge ${
                          fac.isAuthorizedReviewer ? "badge-success" : "badge-gold"
                        }`}
                      >
                        {fac.isAuthorizedReviewer
                          ? "Authorized Reviewer"
                          : "Colloquium Only"}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleToggleAuthorization(fac)}
                        >
                          {fac.isAuthorizedReviewer ? "Revoke" : "Authorize"}
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleDemoteToStudent(fac)}
                        >
                          To Student
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => handleDelete(fac)}
                          aria-label={`Remove ${fac.name}`}
                        >
                          <TrashIcon size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mobile-cards-list" style={{ padding: 14 }}>
            {paginatedFaculty.map((fac) => (
              <div key={fac._id} className="mobile-data-card">
                <div className="mobile-data-card-head">
                  <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                    <UserAvatar
                      name={fac.name}
                      profilePicture={fac.profilePicture}
                      size={38}
                    />
                    <div>
                      <strong>{fac.name}</strong>
                      <div className="field-hint">{fac.email}</div>
                    </div>
                  </div>
                  <span
                    className={`badge ${
                      fac.isAuthorizedReviewer ? "badge-success" : "badge-gold"
                    }`}
                  >
                    {fac.isAuthorizedReviewer ? "Authorized" : "Colloquium"}
                  </span>
                </div>
                <div className="mobile-data-card-meta">
                  <div>
                    <span>Academic Rank</span>
                    <strong>{fac.academicRank || "—"}</strong>
                  </div>
                  <div>
                    <span>Contact</span>
                    <strong>{fac.contactNumber || "—"}</strong>
                  </div>
                  <div>
                    <span>Birthday</span>
                    <strong>{fac.birthday || "—"}</strong>
                  </div>
                </div>
                <div className="mobile-data-card-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleToggleAuthorization(fac)}
                  >
                    {fac.isAuthorizedReviewer ? "Revoke Reviewer" : "Authorize Reviewer"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleDemoteToStudent(fac)}
                  >
                    To Student
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger-outline btn-sm"
                    onClick={() => handleDelete(fac)}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={pageSize}
        onPageChange={setPage}
        itemLabel="faculty"
      />

      {showModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-dialog">
            <div className="modal-head">
              <h3>Add CICS Faculty Account</h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowModal(false)}
                aria-label="Close modal"
              >
                <CloseIcon size={18} />
              </button>
            </div>

            <form className="modal-body" onSubmit={handleCreate}>
              {formError && (
                <div className="alert alert-error" role="alert">
                  <span>{formError}</span>
                </div>
              )}

              <div className="form-grid">
                <div className="field form-span-2">
                  <label htmlFor="fac-name">Full Name</label>
                  <input
                    id="fac-name"
                    className="input"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Prof. Maria Santos"
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="fac-email">Email Address</label>
                  <input
                    id="fac-email"
                    className="input"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="faculty@zppsu.edu.ph"
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="fac-contact">Contact Number</label>
                  <input
                    id="fac-contact"
                    className="input"
                    type="tel"
                    value={form.contactNumber}
                    onChange={(e) =>
                      setForm({ ...form, contactNumber: e.target.value })
                    }
                    placeholder="0917-000-0000"
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="fac-rank">Academic Rank</label>
                  <input
                    id="fac-rank"
                    className="input"
                    value={form.academicRank}
                    onChange={(e) =>
                      setForm({ ...form, academicRank: e.target.value })
                    }
                    placeholder="e.g. Assistant Professor II"
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="fac-bday">Birthday</label>
                  <input
                    id="fac-bday"
                    className="input"
                    type="date"
                    value={form.birthday}
                    onChange={(e) =>
                      setForm({ ...form, birthday: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="fac-program">Department / Program</label>
                  <select
                    id="fac-program"
                    className="select"
                    value={form.program}
                    onChange={(e) =>
                      setForm({ ...form, program: e.target.value })
                    }
                  >
                    <option value="CICS">CICS (All Programs)</option>
                    {CICS_PROGRAMS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.value}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="fac-pass">Initial Password</label>
                  <input
                    id="fac-pass"
                    className="input"
                    type="password"
                    minLength={8}
                    value={form.password}
                    onChange={(e) =>
                      setForm({ ...form, password: e.target.value })
                    }
                    placeholder="Min. 8 characters"
                    required
                  />
                </div>

                <div className="field form-span-2">
                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      cursor: "pointer",
                      textTransform: "none",
                      letterSpacing: "normal",
                      fontSize: "0.9rem",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={form.isAuthorizedReviewer}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          isAuthorizedReviewer: e.target.checked,
                        })
                      }
                    />
                    Authorize this faculty account to approve/decline student research papers
                  </label>
                </div>
              </div>

              <div className="form-actions" style={{ marginTop: 18 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? "Creating..." : "Create Faculty Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default FacultyManagement;
