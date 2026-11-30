import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";

const API_ORIGIN = `${window.location.protocol}//${window.location.hostname}:5000`;

function getProfilePictureUrl(profilePicture) {
  if (!profilePicture) return "";

  if (
    profilePicture.startsWith("http://") ||
    profilePicture.startsWith("https://")
  ) {
    return profilePicture;
  }

  return `${API_ORIGIN}${
    profilePicture.startsWith("/") ? "" : "/"
  }${profilePicture}`;
}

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

  useEffect(() => {
    let mounted = true;

    const fetchStudents = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/users/students");

        const responseStudents = Array.isArray(response.data)
          ? response.data
          : response.data.students || [];

        if (mounted) {
          setStudents(responseStudents);
        }
      } catch (err) {
        if (mounted) {
          setError(
            err.response?.data?.message ||
              "Unable to load student records. Please try again."
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchStudents();

    return () => {
      mounted = false;
    };
  }, []);

  const programs = useMemo(() => {
    return [
      ...new Set(
        students
          .map(getStudentProgram)
          .filter(Boolean)
      ),
    ].sort((a, b) => a.localeCompare(b));
  }, [students]);

  const years = useMemo(() => {
    return [
      ...new Set(
        students
          .map(getStudentYear)
          .filter(Boolean)
      ),
    ].sort((a, b) => String(a).localeCompare(String(b)));
  }, [students]);

  const filteredStudents = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return students.filter((student) => {
      const name = (student.name || "").toLowerCase();
      const email = (student.email || "").toLowerCase();
      const studentId = (student.studentId || "").toLowerCase();
      const program = String(getStudentProgram(student)).toLowerCase();
      const year = String(getStudentYear(student));

      const matchesSearch =
        !keyword ||
        name.includes(keyword) ||
        email.includes(keyword) ||
        studentId.includes(keyword);

      const matchesProgram =
        !programFilter || program === programFilter.toLowerCase();

      const matchesYear =
        !yearFilter || year === String(yearFilter);

      return matchesSearch && matchesProgram && matchesYear;
    });
  }, [students, search, programFilter, yearFilter]);

  const clearFilters = () => {
    setSearch("");
    setProgramFilter("");
    setYearFilter("");
  };

  const hasActiveFilters = Boolean(
    search.trim() || programFilter || yearFilter
  );

  const totalBookmarks = students.reduce(
    (total, student) => total + Number(student.bookmarks?.length || 0),
    0
  );

  const studentsWithProgram = students.filter(
    (student) => getStudentProgram(student)
  ).length;

  return (
    <div className="page students-page">
      <div className="page-heading">
        <span className="eyebrow-plain">DARS Administration</span>
        <h1>Students</h1>
        <p className="page-subtitle">
          View and review the student accounts registered in the research archive.
        </p>
      </div>

      {error && <div className="error-message">{error}</div>}

      <section className="stat-cards">
        <article className="stat-card">
          <span className="stat-value">
            {students.length.toLocaleString()}
          </span>
          <span className="stat-label">Total Students</span>
        </article>

        <article className="stat-card">
          <span className="stat-value">
            {studentsWithProgram.toLocaleString()}
          </span>
          <span className="stat-label">With Program Information</span>
        </article>

        <article className="stat-card">
          <span className="stat-value">
            {totalBookmarks.toLocaleString()}
          </span>
          <span className="stat-label">Total Bookmarks</span>
        </article>
      </section>

      <section className="students-toolbar">
        <div className="search-field students-search-field">
          <input
            type="search"
            placeholder="Search name, email, or Student ID..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search students"
          />
        </div>

        <select
          className="filter-select"
          value={programFilter}
          onChange={(event) => setProgramFilter(event.target.value)}
          aria-label="Filter by program"
        >
          <option value="">All Programs</option>
          {programs.map((program) => (
            <option key={program} value={program}>
              {program}
            </option>
          ))}
        </select>

        <select
          className="filter-select"
          value={yearFilter}
          onChange={(event) => setYearFilter(event.target.value)}
          aria-label="Filter by year level"
        >
          <option value="">All Year Levels</option>
          {years.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="toolbar-button"
          onClick={clearFilters}
          disabled={!hasActiveFilters}
        >
          Clear Filters
        </button>
      </section>

      <div className="students-results-heading">
        <div>
          <h2>Registered Student Accounts</h2>
          <p>
            Showing {filteredStudents.length} of {students.length} students
          </p>
        </div>
      </div>

      <section className="panel table-panel">
        {loading ? (
          <div className="empty-state">
            <p>Loading student records...</p>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="empty-state">
            <h2>No students found</h2>
            <p>
              {hasActiveFilters
                ? "Try changing your search or filters."
                : "Registered student accounts will appear here."}
            </p>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="admin-table students-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Student ID</th>
                  <th>Email Address</th>
                  <th>Program</th>
                  <th>Year Level</th>
                  <th>Joined</th>
                  <th>Bookmarks</th>
                </tr>
              </thead>

              <tbody>
                {filteredStudents.map((student) => {
                  const pictureUrl = getProfilePictureUrl(
                    student.profilePicture
                  );

                  return (
                    <tr key={student._id || student.id || student.email}>
                      <td>
                        <div className="student-cell">
                          <div className="student-avatar">
                            {pictureUrl ? (
                              <img
                                src={pictureUrl}
                                alt=""
                                onError={(event) => {
                                  event.currentTarget.style.display = "none";
                                }}
                              />
                            ) : (
                              (student.name || "S")
                                .charAt(0)
                                .toUpperCase()
                            )}
                          </div>

                          <span className="student-name">
                            {student.name || "Unnamed Student"}
                          </span>
                        </div>
                      </td>

                      <td>{student.studentId || "—"}</td>
                      <td>{student.email || "—"}</td>
                      <td>{getStudentProgram(student) || "—"}</td>
                      <td>{getStudentYear(student) || "—"}</td>
                      <td>{formatDate(student.createdAt)}</td>
                      <td>
                        {Number(student.bookmarks?.length || 0).toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default Students;