import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

const CHART_COLORS = [
  "#7a1e2b",
  "#c9a227",
  "#55785e",
  "#8b6474",
  "#a77d45",
  "#6d8292",
];

function getLabel(item) {
  return item?.program || item?.course || item?._id || item?.name || "Unspecified";
}

function getCount(item) {
  return Number(item?.count || item?.total || item?.paperCount || 0);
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

function BarList({ items = [], color = "maroon" }) {
  const maximum = Math.max(...items.map(getCount), 1);

  if (!items.length) {
    return <div className="analytics-empty">No data available yet.</div>;
  }

  return (
    <div className="bar-chart">
      {items.map((item, index) => {
        const count = getCount(item);
        const width = (count / maximum) * 100;

        return (
          <div className="bar-row" key={`${getLabel(item)}-${index}`}>
            <span className="bar-label" title={getLabel(item)}>
              {getLabel(item)}
            </span>

            <div className="bar-track">
              <div
                className={`bar-fill bar-fill-${color}`}
                style={{ width: `${width}%` }}
              />
            </div>

            <span className="bar-value">{count.toLocaleString()}</span>
          </div>
        );
      })}
    </div>
  );
}

function ProgramDonut({ items = [] }) {
  const total = items.reduce((sum, item) => sum + getCount(item), 0);

  const gradient = useMemo(() => {
    if (!total) return "conic-gradient(#e6e0da 0deg 360deg)";

    let currentAngle = 0;

    const segments = items.map((item, index) => {
      const angle = (getCount(item) / total) * 360;
      const start = currentAngle;
      currentAngle += angle;

      return `${CHART_COLORS[index % CHART_COLORS.length]} ${start}deg ${currentAngle}deg`;
    });

    return `conic-gradient(${segments.join(", ")})`;
  }, [items, total]);

  if (!items.length || total === 0) {
    return <div className="analytics-empty">No program data available yet.</div>;
  }

  return (
    <div className="donut-wrap">
      <div
        className="donut"
        style={{ background: gradient }}
        role="img"
        aria-label="Student distribution by program"
      >
        <div className="donut-hole">
          <strong>{total.toLocaleString()}</strong>
          <span>Students</span>
        </div>
      </div>

      <ul className="donut-legend">
        {items.map((item, index) => (
          <li key={`${getLabel(item)}-${index}`}>
            <span
              className="legend-swatch"
              style={{
                backgroundColor:
                  CHART_COLORS[index % CHART_COLORS.length],
              }}
            />
            <span className="legend-name">{getLabel(item)}</span>
            <span className="legend-count">
              {getCount(item).toLocaleString()}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MonthlyActivity({ items = [] }) {
  const months = items.slice(-6);

  const maximum = Math.max(
    ...months.flatMap((item) => [
      Number(item.students || item.newStudents || 0),
      Number(item.papers || item.newPapers || 0),
    ]),
    1
  );

  if (!months.length) {
    return <div className="analytics-empty">No monthly activity available yet.</div>;
  }

  return (
    <>
      <div className="month-chart">
        {months.map((item, index) => {
          const students = Number(item.students || item.newStudents || 0);
          const papers = Number(item.papers || item.newPapers || 0);

          const studentHeight = (students / maximum) * 100;
          const paperHeight = (papers / maximum) * 100;

          return (
            <div className="month-col" key={item.month || item.label || index}>
              <div className="month-bars">
                <div
                  className="month-bar month-bar-students"
                  style={{ height: `${Math.max(studentHeight, 2)}%` }}
                  title={`${students} new students`}
                >
                  {students > 0 && <span>{students}</span>}
                </div>

                <div
                  className="month-bar month-bar-papers"
                  style={{ height: `${Math.max(paperHeight, 2)}%` }}
                  title={`${papers} new papers`}
                >
                  {papers > 0 && <span>{papers}</span>}
                </div>
              </div>

              <span className="month-label">
                {item.month || item.label || "—"}
              </span>
            </div>
          );
        })}
      </div>

      <div className="chart-legend">
        <span>
          <i className="legend-dot legend-students" />
          New Students
        </span>
        <span>
          <i className="legend-dot legend-papers" />
          New Papers
        </span>
      </div>
    </>
  );
}

function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchAnalytics = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await api.get("/analytics/summary");
      setData(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load analytics information. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="page">
        <div className="page-heading">
          <span className="eyebrow-plain">DARS Administration</span>
          <h1>Analytics</h1>
          <p className="page-subtitle">
            Review research archive and student activity.
          </p>
        </div>

        <div className="panel analytics-loading">
          Loading analytics...
        </div>
      </div>
    );
  }

  const byCourse = Array.isArray(data?.byCourse) ? data.byCourse : [];
  const byYear = Array.isArray(data?.byYear) ? data.byYear : [];
  const studentsByProgram = Array.isArray(data?.studentsByProgram)
    ? data.studentsByProgram
    : [];
  const mostBookmarked = Array.isArray(data?.mostBookmarked)
    ? data.mostBookmarked
    : [];
  const recentStudents = Array.isArray(data?.recentStudents)
    ? data.recentStudents
    : [];
  const monthly = Array.isArray(data?.monthly) ? data.monthly : [];

  return (
    <div className="page analytics-page">
      <div className="page-heading page-heading-row">
        <div>
          <span className="eyebrow-plain">DARS Administration</span>
          <h1>Analytics</h1>
          <p className="page-subtitle">
            A clear overview of research archive records and student activity.
          </p>
        </div>

        <div className="page-actions">
          <button
            type="button"
            className="toolbar-button"
            onClick={() => fetchAnalytics(true)}
            disabled={refreshing}
          >
            {refreshing ? "Refreshing..." : "Refresh Data"}
          </button>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <section className="analytics-stat-grid">
        <article className="analytics-stat-card">
          <span className="analytics-stat-label">Research Papers</span>
          <strong>{Number(data?.totalPapers || 0).toLocaleString()}</strong>
          <span className="analytics-stat-caption">Total archived papers</span>
        </article>

        <article className="analytics-stat-card">
          <span className="analytics-stat-label">Registered Students</span>
          <strong>{Number(data?.totalStudents || 0).toLocaleString()}</strong>
          <span className="analytics-stat-caption">Student accounts</span>
        </article>

        <article className="analytics-stat-card">
          <span className="analytics-stat-label">New This Month</span>
          <strong>
            {Number(data?.newStudentsThisMonth || 0).toLocaleString()}
          </strong>
          <span className="analytics-stat-caption">New student registrations</span>
        </article>

        <article className="analytics-stat-card">
          <span className="analytics-stat-label">Total Bookmarks</span>
          <strong>{Number(data?.totalBookmarks || 0).toLocaleString()}</strong>
          <span className="analytics-stat-caption">Saved research papers</span>
        </article>
      </section>

      <section className="panel analytics-panel">
        <div className="analytics-panel-heading">
          <div>
            <span className="admin-section-kicker">Activity overview</span>
            <h2>Monthly Archive Activity</h2>
            <p>New student registrations and research papers over time.</p>
          </div>
        </div>

        <MonthlyActivity items={monthly} />
      </section>

      <section className="analytics-grid">
        <div className="panel analytics-panel">
          <div className="analytics-panel-heading">
            <div>
              <span className="admin-section-kicker">Student records</span>
              <h2>Students by Program</h2>
              <p>Distribution of registered students by program.</p>
            </div>
          </div>

          <ProgramDonut items={studentsByProgram} />
        </div>

        <div className="panel analytics-panel">
          <div className="analytics-panel-heading">
            <div>
              <span className="admin-section-kicker">Archive records</span>
              <h2>Papers by Program</h2>
              <p>Number of archived research papers per program.</p>
            </div>
          </div>

          <BarList items={byCourse} color="maroon" />
        </div>
      </section>

      <section className="analytics-grid">
        <div className="panel analytics-panel">
          <div className="analytics-panel-heading">
            <div>
              <span className="admin-section-kicker">Academic records</span>
              <h2>Papers by Year</h2>
              <p>Research papers grouped by publication year.</p>
            </div>
          </div>

          <BarList items={byYear} color="gold" />
        </div>

        <div className="panel analytics-panel">
          <div className="analytics-panel-heading">
            <div>
              <span className="admin-section-kicker">Student activity</span>
              <h2>Most Bookmarked Papers</h2>
              <p>Research papers saved most often by students.</p>
            </div>
          </div>

          {mostBookmarked.length > 0 ? (
            <ol className="analytics-bookmark-list">
              {mostBookmarked.slice(0, 5).map((paper, index) => (
                <li key={paper._id || paper.id || index}>
                  <span className="analytics-rank">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <div>
                    <strong>{paper.title || "Untitled Research Paper"}</strong>
                    <span>{paper.author || "Author not specified"}</span>
                  </div>

                  <b>
                    {Number(
                      paper.bookmarkCount ||
                        paper.bookmarksCount ||
                        paper.totalBookmarks ||
                        paper.count ||
                        0
                    ).toLocaleString()}
                  </b>
                </li>
              ))}
            </ol>
          ) : (
            <div className="analytics-empty">
              No bookmarked papers available yet.
            </div>
          )}
        </div>
      </section>

      <section className="panel analytics-panel">
        <div className="analytics-panel-heading analytics-recent-heading">
          <div>
            <span className="admin-section-kicker">Latest registrations</span>
            <h2>Recently Registered Students</h2>
            <p>Latest student accounts added to the system.</p>
          </div>

          <Link to="/admin/students" className="admin-text-link">
            View all students
          </Link>
        </div>

        {recentStudents.length > 0 ? (
          <div className="table-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Email Address</th>
                  <th>Program</th>
                  <th>Year Level</th>
                  <th>Date Registered</th>
                </tr>
              </thead>

              <tbody>
                {recentStudents.slice(0, 8).map((student, index) => (
                  <tr key={student._id || student.id || index}>
                    <td>{student.name || "Unnamed Student"}</td>
                    <td>{student.email || "—"}</td>
                    <td>{student.program || student.course || "—"}</td>
                    <td>{student.year || student.yearLevel || "—"}</td>
                    <td>{formatDate(student.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="analytics-empty">
            No recent student registrations available.
          </div>
        )}
      </section>
    </div>
  );
}

export default Analytics;