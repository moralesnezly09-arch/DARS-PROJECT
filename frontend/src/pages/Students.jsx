import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { CICS_PROGRAMS } from "../constants/academic";
import Pagination, { usePagination } from "../components/Pagination";
import UserAvatar from "../components/UserAvatar";
import { CloseIcon } from "../components/Icons";

function formatDate(date) {
  if (!date) return "—";
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "—";
  return parsedDate.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getStudentYear(student) {
  return student.year || student.yearLevel || "";
}

function getStudentProgram(student) {
  return student.program || student.course || "";
}

function Students() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [programFilter, setProgramFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [promoteOpen, setPromoteOpen] = useState(false);
  const [academicRank, setAcademicRank] = useState("Instructor I");
  const [contactNumber, setContactNumber] = useState("");
  const [authorizeReviewer, setAuthorizeReviewer] = useState(true);
  const [promoting, setPromoting] = useState(false);
  const [promoteError, setPromoteError] = useState("");

  useEffect(() => {
    let mounted = true;

    const fetchStudents = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await api.get("/users/students");
        const list = Array.isArray(response.data)
          ? response.data
          : response.data.students || [];
        if (mounted) setStudents(list);
      } catch (err) {
        if (mounted) {
          setError(
            err.response?.data?.message ||
              "Unable to load student records. Please try again."
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchStudents();
    return () => {
      mounted = false;
    };
  }, []);

  const programs = CICS_PROGRAMS.map((p) => p.value);

  const years = useMemo(() => {
    return [...new Set(students.map(getStudentYear).filter(Boolean))].sort((a, b) =>
      String(a).localeCompare(String(b))
    );
  }, [students]);

  const filteredStudents = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return students.filter((student) => {
      const matchesSearch =
        !keyword ||
        (student.name || "").toLowerCase().includes(keyword) ||
        (student.email || "").toLowerCase().includes(keyword) ||
        (student.studentId || "").toLowerCase().includes(keyword);

      const matchesProgram =
        !programFilter ||
        String(getStudentProgram(student)).toUpperCase() === programFilter;

      const matchesYear =
        !yearFilter || String(getStudentYear(student)) === String(yearFilter);

      return matchesSearch && matchesProgram && matchesYear;
    });
  }, [students, search, programFilter, yearFilter]);

  const {
    page,
    setPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems: paginatedStudents,
  } = usePagination(
    filteredStudents,
    10,
    `${search}|${programFilter}|${yearFilter}`
  );

  const cicsStudentCount = students.filter((s) =>
    ["BSIT", "BSIS"].includes(String(getStudentProgram(s)).toUpperCase())
  ).length;

  const legacyStudentCount = students.length - cicsStudentCount;
  const hasFilters = Boolean(search.trim() || programFilter || yearFilter);

  const openStudentDetails = (student) => {
    setSelectedStudent(student);
    setPromoteOpen(false);
    setAcademicRank("Instructor I");
    setContactNumber("");
    setAuthorizeReviewer(true);
    setPromoteError("");
  };

  const handlePromoteToFaculty = async (e) => {
    e.preventDefault();
    if (!selectedStudent) return;
    try {
      setPromoting(true);
      setPromoteError("");
      const res = await api.patch(`/users/${selectedStudent._id}/role`, {
        role: "faculty",
        academicRank: academicRank.trim(),
        contactNumber: contactNumber.trim(),
        isAuthorizedReviewer: authorizeReviewer,
      });
      setStudents((prev) => prev.filter((s) => s._id !== selectedStudent._id));
      setFeedback(
        res.data?.message ||
          `${selectedStudent.name} is now registered as Faculty Staff.`
      );
      setSelectedStudent(null);
    } catch (err) {
      setPromoteError(
        err.response?.data?.message || "Unable to change account role."
      );
    } finally {
      setPromoting(false);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">Student Directory</span>
          <h2>Students</h2>
          <p className="page-subtitle">
            Review registered BSIT and BSIS student accounts in the CICS archive.
          </p>
        </div>
        <span className="badge badge-maroon">
          {filteredStudents.length} of {students.length} students
        </span>
      </div>

      {feedback && (
        <div className="alert alert-success" role="status">
          <span>{feedback}</span>
          <Link to="/admin/faculty" className="btn-link">
            Open Faculty &amp; Reviewers →
          </Link>
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <section className="stat-grid stat-grid-3">
        <article className="stat-card">
          <span className="stat-card-label">Total Students</span>
          <strong className="stat-card-value">{students.length}</strong>
          <span className="stat-card-note">All registered student accounts</span>
        </article>

        <article className="stat-card">
          <span className="stat-card-label">BSIT / BSIS Accounts</span>
          <strong className="stat-card-value">{cicsStudentCount}</strong>
          <span className="stat-card-note">Active CICS programs</span>
        </article>

        <article className="stat-card">
          <span className="stat-card-label">Legacy / Review</span>
          <strong className="stat-card-value">{legacyStudentCount}</strong>
          <span className="stat-card-note">Accounts outside BSIT/BSIS</span>
        </article>
      </section>

      <section className="filter-toolbar">
        <div className="filter-row">
          <div className="field">
            <label htmlFor="students-search">Search Students</label>
            <input
              id="students-search"
              className="input"
              type="search"
              placeholder="Name, email, or Student ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="students-program">Program</label>
            <select
              id="students-program"
              className="select"
              value={programFilter}
              onChange={(e) => setProgramFilter(e.target.value)}
            >
              <option value="">All CICS Programs</option>
              {programs.map((program) => (
                <option key={program} value={program}>
                  {program}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="students-year">Year Level</label>
            <select
              id="students-year"
              className="select"
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
            >
              <option value="">All Year Levels</option>
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>

          {hasFilters && (
            <div style={{ display: "flex", alignItems: "flex-end" }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setSearch("");
                  setProgramFilter("");
                  setYearFilter("");
                }}
              >
                Clear Filters
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="panel" style={{ padding: 0, overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: 24 }}>
            <p className="field-hint">Loading student records...</p>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="empty-box" style={{ border: "none" }}>
            <h3>No students found</h3>
            <p>
              {hasFilters
                ? "Try adjusting your search or filters."
                : "Registered student accounts will appear here."}
            </p>
          </div>
        ) : (
          <>
            <div className="table-wrap desktop-table-only">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Student ID</th>
                    <th>Email Address</th>
                    <th>Program</th>
                    <th>Year Level</th>
                    <th>Joined</th>
                    <th>Bookmarks</th>
                    <th style={{ textAlign: "right" }}>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedStudents.map((student) => {
                    const bookmarkTotal =
                      student.bookmarkCount ?? student.bookmarks?.length ?? 0;

                    return (
                      <tr key={student._id || student.email}>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <UserAvatar
                              name={student.name}
                              profilePicture={student.profilePicture}
                              size={36}
                            />
                            <strong>{student.name || "Unnamed Student"}</strong>
                          </div>
                        </td>
                        <td>{student.studentId || "—"}</td>
                        <td>{student.email || "—"}</td>
                        <td>
                          <span className="badge badge-maroon">
                            {getStudentProgram(student) || "—"}
                          </span>
                        </td>
                        <td>{getStudentYear(student) || "—"}</td>
                        <td>{formatDate(student.createdAt)}</td>
                        <td>{Number(bookmarkTotal).toLocaleString()}</td>
                        <td style={{ textAlign: "right" }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => openStudentDetails(student)}
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mobile-cards-list" style={{ padding: 12 }}>
              {paginatedStudents.map((student) => {
                const bookmarkTotal =
                  student.bookmarkCount ?? student.bookmarks?.length ?? 0;

                return (
                  <article
                    className="mobile-data-card"
                    key={`m-${student._id || student.email}`}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                        <UserAvatar
                          name={student.name}
                          profilePicture={student.profilePicture}
                          size={38}
                        />
                        <strong>{student.name || "Unnamed Student"}</strong>
                      </div>
                      <span className="badge badge-maroon">
                        {getStudentProgram(student) || "—"}
                      </span>
                    </div>
                    <span className="field-hint">
                      ID: {student.studentId || "—"} · {student.email}
                    </span>
                    <span className="field-hint">
                      Year: {getStudentYear(student) || "—"} · Bookmarks: {bookmarkTotal}
                    </span>
                    <div className="page-actions" style={{ marginTop: 4 }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openStudentDetails(student)}
                      >
                        View Details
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
        itemLabel="students"
      />

      {selectedStudent && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Student details">
          <div className="modal-dialog" style={{ maxWidth: 480 }}>
            <div className="modal-head">
              <h3>Student Information</h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setSelectedStudent(null)}
                aria-label="Close student details"
              >
                <CloseIcon size={18} />
              </button>
            </div>

            <div className="modal-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <UserAvatar
                  name={selectedStudent.name}
                  profilePicture={selectedStudent.profilePicture}
                  size={54}
                />
                <div>
                  <strong style={{ fontSize: "1.1rem" }}>{selectedStudent.name}</strong>
                  <p className="field-hint" style={{ marginTop: 2 }}>
                    {selectedStudent.email}
                  </p>
                </div>
              </div>

              <div className="paper-meta-grid" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
                <div className="paper-meta-cell">
                  <span>Student ID</span>
                  <strong>{selectedStudent.studentId || "—"}</strong>
                </div>
                <div className="paper-meta-cell">
                  <span>Program</span>
                  <strong>{getStudentProgram(selectedStudent) || "—"}</strong>
                </div>
                <div className="paper-meta-cell">
                  <span>Year Level</span>
                  <strong>{getStudentYear(selectedStudent) || "—"}</strong>
                </div>
                <div className="paper-meta-cell">
                  <span>Saved Bookmarks</span>
                  <strong>
                    {selectedStudent.bookmarkCount ??
                      selectedStudent.bookmarks?.length ??
                      0}
                  </strong>
                </div>
              </div>

              <div style={{ borderTop: "1px solid var(--border)", paddingTop: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <div>
                    <strong style={{ fontSize: "0.9rem" }}>Account Role: Student</strong>
                    <p className="field-hint" style={{ margin: "2px 0 0" }}>
                      Promote this account to Faculty Staff &amp; Reviewer if she is CICS faculty.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setPromoteOpen((prev) => !prev)}
                  >
                    {promoteOpen ? "Cancel" : "Change Role → Faculty"}
                  </button>
                </div>

                {promoteOpen && (
                  <form
                    onSubmit={handlePromoteToFaculty}
                    style={{
                      marginTop: 12,
                      padding: 12,
                      borderRadius: 10,
                      background: "var(--surface-muted)",
                      border: "1px solid var(--border)",
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                    }}
                  >
                    {promoteError && (
                      <div className="alert alert-error" role="alert">
                        <span>{promoteError}</span>
                      </div>
                    )}
                    <div className="field">
                      <label htmlFor="promote-rank">Academic Rank</label>
                      <input
                        id="promote-rank"
                        className="input"
                        value={academicRank}
                        onChange={(e) => setAcademicRank(e.target.value)}
                        placeholder="e.g. Instructor I / Assistant Professor"
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="promote-contact">Contact Number (optional)</label>
                      <input
                        id="promote-contact"
                        className="input"
                        value={contactNumber}
                        onChange={(e) => setContactNumber(e.target.value)}
                        placeholder="09XXXXXXXXX"
                      />
                    </div>
                    <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.86rem", cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={authorizeReviewer}
                        onChange={(e) => setAuthorizeReviewer(e.target.checked)}
                      />
                      Authorize as Research Paper Reviewer
                    </label>
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      disabled={promoting}
                    >
                      {promoting ? "Updating role..." : "Confirm: Register as Faculty Staff"}
                    </button>
                  </form>
                )}
              </div>

              <div className="form-actions">
                <Link
                  to={`/admin/messages/${selectedStudent._id}`}
                  className="btn btn-primary"
                >
                  Open Support Chat
                </Link>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setSelectedStudent(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Students;
