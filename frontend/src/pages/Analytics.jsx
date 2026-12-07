import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { CICS_PROGRAMS } from "../constants/academic";

function formatDate(date) {
  if (!date) return "—";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function BarList({ items = [], labelKey, color = "maroon", maxVisible = 6 }) {
  const [expanded, setExpanded] = useState(false);
  const max = Math.max(...items.map((item) => Number(item.count || 0)), 1);

  if (!items.length) {
    return <p className="field-hint">No data available yet.</p>;
  }

  const hasMore = items.length > maxVisible;
  const visibleItems = expanded ? items : items.slice(0, maxVisible);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div className={`bar-chart ${expanded && hasMore ? "bar-chart-scroll" : ""}`}>
        {visibleItems.map((item, idx) => {
          const label = item[labelKey] || item._id || "Unspecified";
          const count = Number(item.count || 0);
          return (
            <div className="bar-row" key={`${label}-${idx}`}>
              <span className="bar-label">{label}</span>
              <div className="bar-track">
                <div
                  className={`bar-fill ${color === "gold" ? "bar-fill-gold" : ""}`}
                  style={{ width: `${(count / max) * 100}%` }}
                />
              </div>
              <span className="bar-value">{count.toLocaleString()}</span>
            </div>
          );
        })}
      </div>
      {hasMore && (
        <button
          type="button"
          className="btn-link"
          style={{ alignSelf: "flex-start" }}
          onClick={() => setExpanded((prev) => !prev)}
        >
          {expanded ? `Show top ${maxVisible}` : `Show all (${items.length})`}
        </button>
      )}
    </div>
  );
}

function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [yearFilter, setYearFilter] = useState("");
  const [semesterFilter, setSemesterFilter] = useState("");
  const [programFilter, setProgramFilter] = useState("");
  const [programOptions, setProgramOptions] = useState(CICS_PROGRAMS);
  const [semesterOptions, setSemesterOptions] = useState([
    "1st Semester",
    "2nd Semester",
    "Summer",
  ]);

  const fetchAnalytics = async (
    isRefresh = false,
    filters = {
      year: yearFilter,
      semester: semesterFilter,
      program: programFilter,
    }
  ) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError("");
      const response = await api.get("/analytics/summary", {
        params: {
          year: filters.year || undefined,
          semester: filters.semester || undefined,
          program: filters.program || undefined,
        },
      });
      setData(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load analytics information."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
    api
      .get("/settings/academic")
      .then((res) => {
        if (Array.isArray(res.data?.programs) && res.data.programs.length > 0) {
          setProgramOptions(
            res.data.programs.map((p) => ({ value: p.code, label: p.code }))
          );
        }
        if (
          Array.isArray(res.data?.semesters) &&
          res.data.semesters.length > 0
        ) {
          setSemesterOptions(res.data.semesters);
        }
      })
      .catch(() => {});
  }, []);

  if (loading) {
    return (
      <div className="panel">
        <p className="field-hint">Loading analytics...</p>
      </div>
    );
  }

  const byCourse = Array.isArray(data?.byCourse) ? data.byCourse : [];
  const byYear = Array.isArray(data?.byYear)
    ? [...data.byYear].sort((a, b) => Number(b.year || 0) - Number(a.year || 0))
    : [];
  const bySemester = Array.isArray(data?.bySemester) ? data.bySemester : [];
  const studentsByProgram = Array.isArray(data?.studentsByProgram)
    ? data.studentsByProgram
    : [];
  const mostBookmarked = Array.isArray(data?.mostBookmarked)
    ? data.mostBookmarked
    : [];
  const recentStudents = Array.isArray(data?.recentStudents)
    ? data.recentStudents
    : [];
  const monthly = Array.isArray(data?.monthly) ? data.monthly.slice(-6) : [];

  const maxMonthly = Math.max(
    ...monthly.flatMap((m) => [Number(m.students || 0), Number(m.papers || 0)]),
    1
  );

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">Archive Reports</span>
          <h2>Analytics</h2>
          <p className="page-subtitle">
            Summary of CICS research papers, student growth, and bookmark activity.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => fetchAnalytics(true)}
          disabled={refreshing}
        >
          {refreshing ? "Refreshing..." : "Refresh Data"}
        </button>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <section className="filter-toolbar">
        <div className="filter-row">
          <div className="field">
            <label htmlFor="report-year">Report Year</label>
            <input
              id="report-year"
              className="input"
              type="number"
              min="1990"
              max={new Date().getFullYear() + 1}
              placeholder="All Years"
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="report-semester">Semester</label>
            <select
              id="report-semester"
              className="select"
              value={semesterFilter}
              onChange={(e) => {
                const nextSem = e.target.value;
                setSemesterFilter(nextSem);
                fetchAnalytics(true, {
                  year: yearFilter,
                  semester: nextSem,
                  program: programFilter,
                });
              }}
            >
              <option value="">All Semesters</option>
              {semesterOptions.map((sem) => (
                <option key={sem} value={sem}>
                  {sem}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="report-program">Program</label>
            <select
              id="report-program"
              className="select"
              value={programFilter}
              onChange={(e) => {
                const nextProg = e.target.value;
                setProgramFilter(nextProg);
                fetchAnalytics(true, {
                  year: yearFilter,
                  semester: semesterFilter,
                  program: nextProg,
                });
              }}
            >
              <option value="">All CICS Programs</option>
              {programOptions.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.value}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() =>
                fetchAnalytics(true, {
                  year: yearFilter,
                  semester: semesterFilter,
                  program: programFilter,
                })
              }
            >
              Apply Filter
            </button>
            {(yearFilter || semesterFilter || programFilter) && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setYearFilter("");
                  setSemesterFilter("");
                  setProgramFilter("");
                  fetchAnalytics(true, { year: "", semester: "", program: "" });
                }}
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="stat-grid stat-grid-3">
        <article className="stat-card">
          <span className="stat-card-label">Approved Papers</span>
          <strong className="stat-card-value">
            {Number(data?.totalPapers || 0).toLocaleString()}
          </strong>
          <span className="stat-card-note">
            {yearFilter || semesterFilter || programFilter
              ? "Matching selected report filters"
              : "Total published CICS studies"}
          </span>
        </article>

        <article className="stat-card">
          <span className="stat-card-label">Pending Submissions</span>
          <strong className="stat-card-value">
            {Number(data?.pendingPapersCount || 0).toLocaleString()}
          </strong>
          <span className="stat-card-note">Awaiting faculty or admin approval</span>
        </article>

        <article className="stat-card">
          <span className="stat-card-label">CICS Students</span>
          <strong className="stat-card-value">
            {Number(data?.totalStudents || 0).toLocaleString()}
          </strong>
          <span className="stat-card-note">
            +{Number(data?.newStudentsThisMonth || 0)} new this month ·{" "}
            {Number(data?.facultyCount || 0)} faculty ·{" "}
            {Number(data?.colloquiumCount || 0)} colloquiums
          </span>
        </article>
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Monthly Activity</h3>
            <p>New student registrations and newly uploaded research papers.</p>
          </div>
        </div>

        {monthly.length === 0 ? (
          <p className="field-hint">No monthly activity yet.</p>
        ) : (
          <>
            <div className="month-chart">
              {monthly.map((m, idx) => {
                const students = Number(m.students || 0);
                const papers = Number(m.papers || 0);
                return (
                  <div className="month-col" key={`${m.month}-${idx}`}>
                    <div className="month-bars">
                      <div
                        className="month-bar month-bar-students"
                        style={{
                          height: `${Math.max((students / maxMonthly) * 100, 4)}%`,
                        }}
                        title={`${students} new students`}
                      />
                      <div
                        className="month-bar month-bar-papers"
                        style={{
                          height: `${Math.max((papers / maxMonthly) * 100, 4)}%`,
                        }}
                        title={`${papers} new papers`}
                      />
                    </div>
                    <span className="month-label">{m.month}</span>
                  </div>
                );
              })}
            </div>

            <div className="chart-legend">
              <span className="legend-item">
                <span
                  className="legend-swatch"
                  style={{ background: "var(--maroon)" }}
                />
                New Students
              </span>
              <span className="legend-item">
                <span
                  className="legend-swatch"
                  style={{ background: "var(--gold)" }}
                />
                New Papers
              </span>
            </div>
          </>
        )}
      </section>

      <section className="analytics-two-col">
        <div className="panel">
          <div className="panel-header">
            <div>
              <h3>Papers per Program</h3>
              <p>Research output across BSIT and BSIS.</p>
            </div>
          </div>
          <BarList items={byCourse} labelKey="course" color="maroon" />
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h3>Papers per Year</h3>
              <p>Archived studies grouped by publication year.</p>
            </div>
          </div>
          <BarList items={byYear} labelKey="year" color="gold" />
        </div>
      </section>

      <section className="analytics-two-col">
        <div className="panel">
          <div className="panel-header">
            <div>
              <h3>Papers per Semester</h3>
              <p>Research distribution across academic terms.</p>
            </div>
          </div>
          <BarList items={bySemester} labelKey="semester" color="gold" />
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h3>Students by Program</h3>
              <p>Registered student distribution.</p>
            </div>
          </div>
          <BarList items={studentsByProgram} labelKey="program" color="maroon" />
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Most Bookmarked Papers</h3>
            <p>Research papers saved most frequently by students.</p>
          </div>
        </div>

        {mostBookmarked.length === 0 ? (
          <p className="field-hint">No bookmarked papers yet.</p>
        ) : (
          <div className="list-stack">
            {mostBookmarked.slice(0, 5).map((paper, idx) => (
              <div
                className="list-row"
                key={paper.id || idx}
                style={{ paddingLeft: 0, paddingRight: 0 }}
              >
                <div style={{ minWidth: 0 }}>
                  <strong style={{ display: "block", fontSize: "0.9rem" }}>
                    {idx + 1}. {paper.title}
                  </strong>
                  <span className="field-hint">{paper.author}</span>
                </div>
                <span className="badge badge-gold">
                  {Number(paper.count || 0)} saved
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="panel" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h3 style={{ fontFamily: "var(--font-serif)", fontSize: "1.1rem" }}>
              Recently Registered Students
            </h3>
          </div>
          <Link to="/admin/students" className="btn-link">
            View all students →
          </Link>
        </div>

        {recentStudents.length === 0 ? (
          <div style={{ padding: 20 }}>
            <p className="field-hint">No recent registrations.</p>
          </div>
        ) : (
          <>
            <div className="table-wrap desktop-table-only">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Program</th>
                    <th>Year Level</th>
                    <th>Date Registered</th>
                  </tr>
                </thead>
                <tbody>
                  {recentStudents.map((student, idx) => (
                    <tr key={student.id || idx}>
                      <td><strong>{student.name}</strong></td>
                      <td>
                        <span className="badge badge-maroon">
                          {student.program || "—"}
                        </span>
                      </td>
                      <td>{student.year || "—"}</td>
                      <td>{formatDate(student.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mobile-cards-list" style={{ padding: 12 }}>
              {recentStudents.map((student, idx) => (
                <article className="mobile-data-card" key={`m-${student.id || idx}`}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <strong>{student.name}</strong>
                    <span className="badge badge-maroon">
                      {student.program || "—"}
                    </span>
                  </div>
                  <span className="field-hint">
                    {student.year || "Year not set"} · Joined {formatDate(student.createdAt)}
                  </span>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

export default Analytics;
