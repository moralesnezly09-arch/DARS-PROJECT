import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";

function getLabel(item) {
  return item?.course || item?.program || item?._id || item?.name || "Unspecified";
}

function getCount(item) {
  return Number(item?.count || item?.total || item?.paperCount || 0);
}

function AdminHome() {
  const { user } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/analytics/summary");

        if (mounted) {
          setData(response.data);
        }
      } catch (err) {
        if (mounted) {
          setError(
            err.response?.data?.message ||
              "Unable to load dashboard information. Please try again."
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      mounted = false;
    };
  }, []);

  const courses = Array.isArray(data?.byCourse) ? data.byCourse : [];
  const bookmarkedPapers = Array.isArray(data?.mostBookmarked)
    ? data.mostBookmarked
    : [];

  const topCourses = [...courses]
    .sort((a, b) => getCount(b) - getCount(a))
    .slice(0, 5);

  const totalPapers = Number(data?.totalPapers || 0);
  const totalStudents = Number(data?.totalStudents || 0);
  const totalBookmarks = Number(data?.totalBookmarks || 0);

  const firstName = user?.name?.trim()?.split(" ")[0] || "Admin";

  return (
    <div className="page admin-page">
      <div className="admin-welcome">
        <div>
          <span className="eyebrow-plain">DARS Administration</span>

          <h1>Dashboard</h1>

          <p>
            Welcome back, {firstName}. Here is an overview of your research
            archive.
          </p>
        </div>

        <div className="admin-welcome-mark" aria-hidden="true">
          <span>DARS</span>
          <small>Research Archive</small>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      {loading ? (
        <div className="panel admin-loading">
          <div className="loading-indicator" />
          <p>Loading dashboard information...</p>
        </div>
      ) : (
        <>
          <section className="admin-stat-grid">
            <article className="admin-stat-card">
              <div className="admin-stat-icon paper-icon">P</div>
              <div>
                <span className="admin-stat-label">Research Papers</span>
                <strong className="admin-stat-value">
                  {totalPapers.toLocaleString()}
                </strong>
                <span className="admin-stat-note">
                  Papers in the archive
                </span>
              </div>
            </article>

            <article className="admin-stat-card">
              <div className="admin-stat-icon student-icon">S</div>
              <div>
                <span className="admin-stat-label">Registered Students</span>
                <strong className="admin-stat-value">
                  {totalStudents.toLocaleString()}
                </strong>
                <span className="admin-stat-note">
                  Student accounts
                </span>
              </div>
            </article>

            <article className="admin-stat-card">
              <div className="admin-stat-icon bookmark-icon">B</div>
              <div>
                <span className="admin-stat-label">Total Bookmarks</span>
                <strong className="admin-stat-value">
                  {totalBookmarks.toLocaleString()}
                </strong>
                <span className="admin-stat-note">
                  Papers saved by students
                </span>
              </div>
            </article>
          </section>

          <section className="admin-section">
            <div className="admin-section-heading">
              <div>
                <span className="admin-section-kicker">Quick access</span>
                <h2>Manage DARS</h2>
                <p>Choose a section to manage or review archive information.</p>
              </div>
            </div>

            <div className="admin-action-grid">
              <Link to="/admin/papers" className="admin-action-card">
                <span className="admin-action-symbol">01</span>
                <div>
                  <strong>Research Papers</strong>
                  <span>Add, update, and manage archived research papers.</span>
                </div>
                <span className="admin-action-arrow">→</span>
              </Link>

              <Link to="/admin/students" className="admin-action-card">
                <span className="admin-action-symbol">02</span>
                <div>
                  <strong>Students</strong>
                  <span>View registered student accounts and information.</span>
                </div>
                <span className="admin-action-arrow">→</span>
              </Link>

              <Link to="/admin/analytics" className="admin-action-card">
                <span className="admin-action-symbol">03</span>
                <div>
                  <strong>Analytics</strong>
                  <span>Review archive statistics and student activity.</span>
                </div>
                <span className="admin-action-arrow">→</span>
              </Link>
            </div>
          </section>

          <section className="admin-dashboard-grid">
            <div className="panel admin-data-panel">
              <div className="admin-panel-heading">
                <div>
                  <span className="admin-section-kicker">Archive overview</span>
                  <h2>Papers by Program</h2>
                </div>
                <Link to="/admin/analytics" className="admin-text-link">
                  View analytics
                </Link>
              </div>

              {topCourses.length > 0 ? (
                <div className="admin-program-list">
                  {topCourses.map((item, index) => {
                    const count = getCount(item);
                    const percentage =
                      totalPapers > 0
                        ? Math.min((count / totalPapers) * 100, 100)
                        : 0;

                    return (
                      <div className="admin-program-item" key={`${getLabel(item)}-${index}`}>
                        <div className="admin-program-details">
                          <span>{getLabel(item)}</span>
                          <strong>{count.toLocaleString()}</strong>
                        </div>

                        <div
                          className="admin-progress-track"
                          role="progressbar"
                          aria-valuenow={Math.round(percentage)}
                          aria-valuemin="0"
                          aria-valuemax="100"
                          aria-label={`${getLabel(item)} paper share`}
                        >
                          <div
                            className="admin-progress-fill"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="admin-empty">
                  <strong>No program data yet</strong>
                  <span>Program statistics will appear when data is available.</span>
                </div>
              )}
            </div>

            <div className="panel admin-data-panel">
              <div className="admin-panel-heading">
                <div>
                  <span className="admin-section-kicker">Student activity</span>
                  <h2>Most Bookmarked Papers</h2>
                </div>
              </div>

              {bookmarkedPapers.length > 0 ? (
                <ol className="admin-bookmark-list">
                  {bookmarkedPapers.slice(0, 5).map((paper, index) => (
                    <li key={paper._id || paper.id || index}>
                      <span className="admin-rank">
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      <div className="admin-bookmark-info">
                        <strong>{paper.title || "Untitled Research Paper"}</strong>
                        <span>{paper.author || "Author not specified"}</span>
                      </div>

                      <span className="admin-bookmark-count">
                        {Number(
                          paper.bookmarkCount ||
                            paper.bookmarksCount ||
                            paper.totalBookmarks ||
                            paper.count ||
                            0
                        ).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <div className="admin-empty">
                  <strong>No bookmarked papers yet</strong>
                  <span>Student bookmarks will appear here.</span>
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