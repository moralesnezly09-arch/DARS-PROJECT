import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import UserAvatar from "../components/UserAvatar";
import { ChartIcon, PapersIcon, ShieldIcon, StudentsIcon } from "../components/Icons";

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

function AdminHome() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAllYears, setShowAllYears] = useState(false);

  useEffect(() => {
    let mounted = true;

    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await api.get("/analytics/summary");
        if (mounted) setData(response.data);
      } catch (err) {
        if (mounted) {
          setError(
            err.response?.data?.message ||
              "Unable to load dashboard summary."
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadDashboard();
    return () => {
      mounted = false;
    };
  }, []);

  const firstName = user?.name?.trim()?.split(" ")[0] || "Administrator";
  const totalPapers = Number(data?.totalPapers || 0);
  const totalStudents = Number(data?.totalStudents || 0);
  const newStudentsThisMonth = Number(data?.newStudentsThisMonth || 0);
  const byCourse = Array.isArray(data?.byCourse) ? data.byCourse : [];
  const byYear = Array.isArray(data?.byYear)
    ? [...data.byYear].sort((a, b) => Number(b.year || 0) - Number(a.year || 0))
    : [];
  const visibleYears = showAllYears ? byYear : byYear.slice(0, 5);
  const monthly = Array.isArray(data?.monthly) ? data.monthly.slice(-6) : [];
  const recentPapers = Array.isArray(data?.recentPapers) ? data.recentPapers : [];
  const recentStudents = Array.isArray(data?.recentStudents) ? data.recentStudents : [];

  const maxCourse = Math.max(...byCourse.map((c) => Number(c.count || 0)), 1);
  const maxYear = Math.max(...byYear.map((y) => Number(y.count || 0)), 1);
  const maxMonthly = Math.max(
    ...monthly.flatMap((m) => [Number(m.students || 0), Number(m.papers || 0)]),
    1
  );

  return (
    <div className="page-stack">
      <section className="hero-banner">
        <div className="hero-banner-top">
          <div>
            <span className="hero-eyebrow">CICS Administration</span>
            <h2>Welcome back, {firstName}</h2>
            <p>
              Overview of CICS BSIT & BSIS research papers, pending reviews, faculty reviewers, and colloquium activity.
            </p>
          </div>

          <div className="page-actions">
            <Link to="/admin/papers" className="btn btn-primary">
              Manage Papers
            </Link>
            <Link to="/admin/colloquium" className="btn btn-secondary">
              Colloquium
            </Link>
          </div>
        </div>
      </section>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="panel">
          <p className="field-hint">Loading dashboard metrics...</p>
        </div>
      ) : (
        <>
          <section className="stat-grid stat-grid-3">
            <Link to="/admin/papers" className="stat-card stat-card-link">
              <div className="stat-card-top">
                <span className="stat-card-label">Total Papers</span>
                <span className="stat-card-icon" aria-hidden="true">
                  <PapersIcon size={17} />
                </span>
              </div>
              <strong className="stat-card-value">
                {totalPapers.toLocaleString()}
              </strong>
              <span className="stat-card-note">Approved BSIT & BSIS studies</span>
            </Link>

            <Link to="/admin/students" className="stat-card stat-card-link">
              <div className="stat-card-top">
                <span className="stat-card-label">Total Students</span>
                <span className="stat-card-icon" aria-hidden="true">
                  <StudentsIcon size={17} />
                </span>
              </div>
              <strong className="stat-card-value">
                {totalStudents.toLocaleString()}
              </strong>
              <span className="stat-card-note">Registered CICS student accounts</span>
            </Link>

            <Link to="/admin/analytics" className="stat-card stat-card-link">
              <div className="stat-card-top">
                <span className="stat-card-label">New Students This Month</span>
                <span className="stat-card-icon" aria-hidden="true">
                  <ChartIcon size={17} />
                </span>
              </div>
              <strong className="stat-card-value">
                {newStudentsThisMonth.toLocaleString()}
              </strong>
              <span className="stat-card-note">Current month registrations</span>
            </Link>
          </section>

          <section className="quick-actions-row">
            <Link to="/admin/papers" className="quick-action-card">
              <span className="quick-action-icon">
                <PapersIcon size={19} />
              </span>
              <div>
                <strong>Manage Papers</strong>
                <span>Upload, edit &amp; archive</span>
              </div>
            </Link>

            <Link to="/faculty/reviews" className="quick-action-card">
              <span className="quick-action-icon">
                <PapersIcon size={19} />
              </span>
              <div>
                <strong>Review Queue</strong>
                <span>
                  {Number(data?.pendingPapersCount || 0)} pending studies
                </span>
              </div>
            </Link>

            <Link to="/admin/colloquium" className="quick-action-card">
              <span className="quick-action-icon">
                <ChartIcon size={19} />
              </span>
              <div>
                <strong>Colloquium</strong>
                <span>Events &amp; schedule</span>
              </div>
            </Link>

            <Link to="/admin/audit-logs" className="quick-action-card">
              <span className="quick-action-icon">
                <ShieldIcon size={19} />
              </span>
              <div>
                <strong>Audit Trail</strong>
                <span>Security activity log</span>
              </div>
            </Link>
          </section>

          <section className="analytics-two-col">
            <div className="panel">
              <div className="panel-header">
                <div>
                  <h3>Papers per Program</h3>
                  <p>Approved studies across CICS programs.</p>
                </div>
                <Link to="/admin/analytics" className="btn-link">
                  Details →
                </Link>
              </div>

              {byCourse.length === 0 ? (
                <p className="field-hint">No program records yet.</p>
              ) : (
                <div className="bar-chart">
                  {byCourse.map((item) => {
                    const count = Number(item.count || 0);
                    return (
                      <div className="bar-row" key={item.course}>
                        <span className="bar-label">{item.course}</span>
                        <div className="bar-track">
                          <div
                            className="bar-fill"
                            style={{ width: `${(count / maxCourse) * 100}%` }}
                          />
                        </div>
                        <span className="bar-value">{count}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="panel">
              <div className="panel-header">
                <div>
                  <h3>Papers per Year</h3>
                  <p>
                    {byYear.length > 5 && !showAllYears
                      ? `Showing latest 5 of ${byYear.length} years`
                      : `Distribution across ${byYear.length} publication ${
                          byYear.length === 1 ? "year" : "years"
                        }`}
                  </p>
                </div>
                {byYear.length > 5 && (
                  <button
                    type="button"
                    className="btn-link"
                    onClick={() => setShowAllYears((prev) => !prev)}
                  >
                    {showAllYears ? "Show latest 5" : `Show all (${byYear.length})`}
                  </button>
                )}
              </div>

              {byYear.length === 0 ? (
                <p className="field-hint">No publication year data yet.</p>
              ) : (
                <div className={`bar-chart ${showAllYears ? "bar-chart-scroll" : ""}`}>
                  {visibleYears.map((item) => {
                    const count = Number(item.count || 0);
                    return (
                      <Link
                        to={`/papers?year=${encodeURIComponent(item.year)}`}
                        className="bar-row bar-row-link"
                        key={item.year}
                        title={`View ${item.year} papers`}
                      >
                        <span className="bar-label">{item.year}</span>
                        <div className="bar-track">
                          <div
                            className="bar-fill bar-fill-gold"
                            style={{ width: `${(count / maxYear) * 100}%` }}
                          />
                        </div>
                        <span className="bar-value">{count}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <div>
                <h3>Monthly Activity</h3>
                <p>New student registrations and paper uploads over the last 6 months.</p>
              </div>
              <Link to="/admin/analytics" className="btn-link">
                Full analytics →
              </Link>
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
                            title={`${papers} uploaded papers`}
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
                    Uploaded Papers
                  </span>
                </div>
              </>
            )}
          </section>

          <section className="quick-actions-row">
            <Link to="/admin/papers" className="quick-action-card">
              <span className="quick-action-icon">
                <PapersIcon size={19} />
              </span>
              <div>
                <strong>Manage Papers</strong>
                <span>Upload, edit &amp; archive</span>
              </div>
            </Link>

            <Link to="/faculty/reviews" className="quick-action-card">
              <span className="quick-action-icon">
                <PapersIcon size={19} />
              </span>
              <div>
                <strong>Review Queue</strong>
                <span>
                  {Number(data?.pendingPapersCount || 0)} pending studies
                </span>
              </div>
            </Link>

            <Link to="/admin/colloquium" className="quick-action-card">
              <span className="quick-action-icon">
                <ChartIcon size={19} />
              </span>
              <div>
                <strong>Colloquium</strong>
                <span>Events &amp; schedule</span>
              </div>
            </Link>

            <Link to="/admin/audit-logs" className="quick-action-card">
              <span className="quick-action-icon">
                <ShieldIcon size={19} />
              </span>
              <div>
                <strong>Audit Trail</strong>
                <span>Security activity log</span>
              </div>
            </Link>
          </section>

          <section className="analytics-two-col">
            <div className="panel">
              <div className="panel-header">
                <div>
                  <h3>Recent Uploaded Papers</h3>
                  <p>Latest additions to the archive.</p>
                </div>
                <Link to="/admin/papers" className="btn-link">
                  Manage →
                </Link>
              </div>

              {recentPapers.length === 0 ? (
                <p className="field-hint">No uploaded papers yet.</p>
              ) : (
                <div className="list-stack">
                  {recentPapers.map((paper) => (
                    <div
                      className="list-row"
                      key={paper.id}
                      style={{ paddingLeft: 0, paddingRight: 0 }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ display: "block", fontSize: "0.92rem" }}>
                          {paper.title}
                        </strong>
                        <span className="field-hint">
                          {paper.author} · {paper.course} · {paper.year}
                        </span>
                      </div>
                      <span className="field-hint">
                        {formatDate(paper.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="panel">
              <div className="panel-header">
                <div>
                  <h3>Recent Student Registrations</h3>
                  <p>Newest student accounts in CICS.</p>
                </div>
                <Link to="/admin/students" className="btn-link">
                  View all →
                </Link>
              </div>

              {recentStudents.length === 0 ? (
                <p className="field-hint">No student registrations yet.</p>
              ) : (
                <div className="list-stack">
                  {recentStudents.map((student) => (
                    <div
                      className="list-row"
                      key={student.id}
                      style={{ paddingLeft: 0, paddingRight: 0, alignItems: "center" }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                        <UserAvatar
                          name={student.name}
                          profilePicture={student.profilePicture}
                          size={36}
                        />
                        <div style={{ minWidth: 0 }}>
                          <strong style={{ display: "block", fontSize: "0.92rem" }}>
                            {student.name}
                          </strong>
                          <span className="field-hint">
                            {student.program || "Unspecified"}
                            {student.year ? ` · ${student.year}` : ""}
                          </span>
                        </div>
                      </div>
                      <span className="field-hint">
                        {formatDate(student.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default AdminHome;
