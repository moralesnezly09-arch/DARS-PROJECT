import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { PapersIcon, RibbonIcon, SearchIcon, ShieldIcon, UploadCloudIcon } from "../components/Icons";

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

function FacultyDashboard() {
  const { user } = useAuth();
  const [queue, setQueue] = useState([]);
  const [events, setEvents] = useState([]);
  const [archiveCount, setArchiveCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    const loadFacultyHome = async () => {
      try {
        setLoading(true);
        setError("");
        const requests = [
          api.get("/papers", { params: { sort: "newest" } }),
          api.get("/colloquium"),
        ];
        if (user?.isAuthorizedReviewer) {
          requests.push(api.get("/papers/review/queue"));
        }

        const results = await Promise.allSettled(requests);
        if (!mounted) return;

        if (results[0].status === "fulfilled") {
          setArchiveCount((results[0].value.data || []).length);
        }
        if (results[1].status === "fulfilled") {
          setEvents(Array.isArray(results[1].value.data) ? results[1].value.data : []);
        }
        if (results[2]?.status === "fulfilled") {
          setQueue(Array.isArray(results[2].value.data) ? results[2].value.data : []);
        }
      } catch (err) {
        if (mounted) {
          setError(
            err.response?.data?.message || "Unable to load faculty workspace."
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadFacultyHome();
    return () => {
      mounted = false;
    };
  }, [user?.isAuthorizedReviewer]);

  const pendingItems = queue.filter((item) => item.status === "pending");

  return (
    <div className="page-stack">
      <section className="hero-banner dashboard-hero">
        <div className="hero-banner-top dashboard-hero-top">
          <div className="dashboard-hero-brand">
            <img src="/logo.jpg" alt="CICS Logo" className="dashboard-hero-logo" />
            <div style={{ minWidth: 0 }}>
              <span className="hero-eyebrow">
                CICS Faculty {user?.academicRank ? `· ${user.academicRank}` : ""}
              </span>
              <h2>Welcome, {user?.name || "Faculty Member"}</h2>
            </div>
          </div>
          <span
            className={`badge ${
              user?.isAuthorizedReviewer ? "badge-success" : "badge-gold"
            }`}
          >
            {user?.isAuthorizedReviewer ? "Reviewer" : "Panelist"}
          </span>
        </div>

        <p>
          Review student research submissions, evaluate CICS colloquium entries, and browse the BSIT & BSIS archive.
        </p>
      </section>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <section className="stat-grid stat-grid-3">
        <article className="stat-card">
          <div className="stat-card-top">
            <span className="stat-card-label">Pending Reviews</span>
            <span className="stat-card-icon" aria-hidden="true">
              <ShieldIcon size={17} />
            </span>
          </div>
          <strong className="stat-card-value">
            {user?.isAuthorizedReviewer ? pendingItems.length : "—"}
          </strong>
          <span className="stat-card-note">
            {user?.isAuthorizedReviewer
              ? "Awaiting approval check"
              : "Managed by Admin"}
          </span>
        </article>

        <article className="stat-card">
          <div className="stat-card-top">
            <span className="stat-card-label">Colloquium</span>
            <span className="stat-card-icon" aria-hidden="true">
              <RibbonIcon size={17} />
            </span>
          </div>
          <strong className="stat-card-value">{events.length}</strong>
          <span className="stat-card-note">Congress &amp; schedules</span>
        </article>

        <article className="stat-card">
          <div className="stat-card-horizontal-body">
            <span className="stat-card-label">Approved Archive</span>
            <span className="stat-card-note">Published BSIT &amp; BSIS studies</span>
          </div>
          <div className="stat-card-horizontal-aside">
            <strong className="stat-card-value">{archiveCount}</strong>
            <span className="stat-card-icon" aria-hidden="true">
              <PapersIcon size={17} />
            </span>
          </div>
        </article>
      </section>

      <section className="quick-actions-row">
        <Link to="/faculty/reviews" className="quick-action-card">
          <span className="quick-action-icon">
            <ShieldIcon size={18} />
          </span>
          <div>
            <strong>Review Queue</strong>
            <span>{user?.isAuthorizedReviewer ? `${pendingItems.length} pending` : "Faculty access"}</span>
          </div>
        </Link>

        <Link to="/faculty/colloquium" className="quick-action-card">
          <span className="quick-action-icon">
            <RibbonIcon size={18} />
          </span>
          <div>
            <strong>Colloquium</strong>
            <span>Evaluations &amp; Q&amp;A</span>
          </div>
        </Link>

        <Link to="/papers" className="quick-action-card">
          <span className="quick-action-icon">
            <SearchIcon size={18} />
          </span>
          <div>
            <strong>Browse Papers</strong>
            <span>BSIT &amp; BSIS archive</span>
          </div>
        </Link>

        <Link to="/submit-paper" className="quick-action-card">
          <span className="quick-action-icon">
            <UploadCloudIcon size={18} />
          </span>
          <div>
            <strong>Submit Paper</strong>
            <span>Upload research</span>
          </div>
        </Link>
      </section>

      {loading ? (
        <div className="panel">
          <p className="field-hint">Loading faculty overview...</p>
        </div>
      ) : (
        <section className="analytics-two-col">
          <article className="panel">
            <div className="panel-header">
              <div>
                <h3>Pending Submissions</h3>
                <p>Latest student proposals and final defended studies.</p>
              </div>
              {user?.isAuthorizedReviewer && (
                <Link to="/faculty/reviews" className="btn btn-secondary btn-sm">
                  Open Queue
                </Link>
              )}
            </div>

            {!user?.isAuthorizedReviewer ? (
              <p className="field-hint">
                You are currently registered as a Colloquium reviewer. Ask the CICS Administrator to enable paper approval authorization if needed.
              </p>
            ) : pendingItems.length === 0 ? (
              <p className="field-hint">All student submissions have been reviewed.</p>
            ) : (
              <div className="inbox-list">
                {pendingItems.slice(0, 5).map((item) => (
                  <Link
                    key={item._id}
                    to="/faculty/reviews"
                    className="inbox-item"
                    style={{ paddingLeft: 4, paddingRight: 4 }}
                  >
                    <div className="inbox-item-body">
                      <div className="inbox-item-top">
                        <strong>{item.title}</strong>
                        <span className="badge badge-maroon">{item.course}</span>
                      </div>
                      <p className="inbox-item-preview">
                        {item.author} ·{" "}
                        {item.submissionType === "final" ? "Final" : "Proposal"}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </article>

          <article className="panel">
            <div className="panel-header">
              <div>
                <h3>Colloquium & Research Congress</h3>
                <p>Active evaluation sessions and schedules.</p>
              </div>
              <Link to="/faculty/colloquium" className="btn btn-secondary btn-sm">
                View Events
              </Link>
            </div>

            {events.length === 0 ? (
              <p className="field-hint">No colloquium events scheduled yet.</p>
            ) : (
              <div className="inbox-list">
                {events.slice(0, 5).map((ev) => (
                  <Link
                    key={ev._id}
                    to="/faculty/colloquium"
                    className="inbox-item"
                    style={{ paddingLeft: 4, paddingRight: 4 }}
                  >
                    <div className="inbox-item-body">
                      <div className="inbox-item-top">
                        <strong>{ev.title}</strong>
                        <span className="badge badge-gold">{ev.status}</span>
                      </div>
                      <p className="inbox-item-preview">
                        {formatDate(ev.eventDate)}
                        {ev.venue ? ` · ${ev.venue}` : ""} ·{" "}
                        {(ev.entries || []).length} entries
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </article>
        </section>
      )}
    </div>
  );
}

export default FacultyDashboard;
