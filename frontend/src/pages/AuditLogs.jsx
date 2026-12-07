import { useEffect, useState } from "react";
import api from "../api/axios";
import Pagination from "../components/Pagination";

function formatTimestamp(date) {
  if (!date) return "—";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getSeverityBadgeClass(severity) {
  if (severity === "critical") return "badge badge-danger";
  if (severity === "warning") return "badge badge-gold";
  return "badge";
}

function formatActionLabel(action) {
  return String(action || "EVENT")
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

const CATEGORIES = [
  { value: "", label: "All Categories" },
  { value: "paper", label: "Research Papers" },
  { value: "user", label: "Users & Faculty" },
  { value: "security", label: "Auth & Security" },
  { value: "settings", label: "System Settings" },
  { value: "colloquium", label: "Colloquium" },
];

const SEVERITIES = [
  { value: "", label: "All Severities" },
  { value: "critical", label: "Critical" },
  { value: "warning", label: "Warning" },
  { value: "info", label: "Info" },
];

function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [summary, setSummary] = useState({
    totalLogs: 0,
    criticalCount: 0,
    securityCount: 0,
    last24hCount: 0,
  });
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 15,
    totalPages: 1,
  });

  const [category, setCategory] = useState("");
  const [severity, setSeverity] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchLogs = async (
    nextPage = page,
    filters = { category, severity, search }
  ) => {
    try {
      setLoading(true);
      setError("");
      const res = await api.get("/audit-logs", {
        params: {
          page: nextPage,
          limit: 15,
          category: filters.category || undefined,
          severity: filters.severity || undefined,
          search: filters.search?.trim() || undefined,
        },
      });
      setLogs(Array.isArray(res.data?.logs) ? res.data.logs : []);
      if (res.data?.summary) setSummary(res.data.summary);
      if (res.data?.pagination) setPagination(res.data.pagination);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load security & audit trail logs."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(1, { category: "", severity: "", search: "" });
  }, []);

  const handleApplySearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchLogs(1, { category, severity, search });
  };

  const handleExportCsv = () => {
    if (!logs.length) return;
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [
      ["Timestamp", "Severity", "Category", "Action", "Actor", "Role", "Target", "Details", "IP Address"]
        .map(esc)
        .join(","),
      ...logs.map((log) =>
        [
          formatTimestamp(log.createdAt),
          log.severity,
          log.category,
          log.action,
          log.actorName,
          log.actorRole,
          log.targetLabel,
          log.details,
          log.ipAddress || "",
        ]
          .map(esc)
          .join(",")
      ),
    ];
    const blob = new Blob(["\uFEFF" + rows.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `DARS-Audit-Trail-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">Security & Accountability</span>
          <h2>Audit Trail & Security Log</h2>
          <p className="page-subtitle">
            Append-only log of archive approvals, deletions, role changes, settings updates, and sign-in events.
          </p>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleExportCsv}
            disabled={!logs.length}
          >
            Export Page CSV
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => fetchLogs(page, { category, severity, search })}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "Refresh Log"}
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <section className="stat-grid">
        <article className="stat-card">
          <span className="stat-card-label">Total Logged Events</span>
          <strong className="stat-card-value">
            {Number(summary.totalLogs || 0).toLocaleString()}
          </strong>
          <span className="stat-card-note">Immutable audit records</span>
        </article>

        <article className="stat-card">
          <span className="stat-card-label">Critical Actions</span>
          <strong className="stat-card-value">
            {Number(summary.criticalCount || 0).toLocaleString()}
          </strong>
          <span className="stat-card-note">Deletions & admin promotions</span>
        </article>

        <article className="stat-card">
          <span className="stat-card-label">Security Events</span>
          <strong className="stat-card-value">
            {Number(summary.securityCount || 0).toLocaleString()}
          </strong>
          <span className="stat-card-note">Logins, failures & password resets</span>
        </article>

        <article className="stat-card">
          <span className="stat-card-label">Last 24 Hours</span>
          <strong className="stat-card-value">
            {Number(summary.last24hCount || 0).toLocaleString()}
          </strong>
          <span className="stat-card-note">Recent recorded activity</span>
        </article>
      </section>

      <section className="filter-toolbar">
        <form className="filter-row" onSubmit={handleApplySearch}>
          <div className="field">
            <label htmlFor="audit-search">Search Events</label>
            <input
              id="audit-search"
              className="input"
              placeholder="Actor, paper title, action, or IP..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="audit-category">Category</label>
            <select
              id="audit-category"
              className="select"
              value={category}
              onChange={(e) => {
                const next = e.target.value;
                setCategory(next);
                setPage(1);
                fetchLogs(1, { category: next, severity, search });
              }}
            >
              {CATEGORIES.map((c) => (
                <option key={c.value || "all"} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="audit-severity">Severity</label>
            <select
              id="audit-severity"
              className="select"
              value={severity}
              onChange={(e) => {
                const next = e.target.value;
                setSeverity(next);
                setPage(1);
                fetchLogs(1, { category, severity: next, search });
              }}
            >
              {SEVERITIES.map((s) => (
                <option key={s.value || "all"} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
            <button type="submit" className="btn btn-primary">
              Search
            </button>
            {(search || category || severity) && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setSearch("");
                  setCategory("");
                  setSeverity("");
                  setPage(1);
                  fetchLogs(1, { category: "", severity: "", search: "" });
                }}
              >
                Reset
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="panel" style={{ padding: 0, overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: 24 }}>
            <p className="field-hint">Loading audit trail...</p>
          </div>
        ) : logs.length === 0 ? (
          <div style={{ padding: 24 }}>
            <p className="field-hint">No audit events match the selected filters.</p>
          </div>
        ) : (
          <>
            <div className="table-wrap desktop-table-only">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Severity</th>
                    <th>Action</th>
                    <th>Actor</th>
                    <th>Target & Details</th>
                    <th>IP Address</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log._id}>
                      <td style={{ whiteSpace: "nowrap", fontSize: "0.84rem" }}>
                        {formatTimestamp(log.createdAt)}
                      </td>
                      <td>
                        <span className={getSeverityBadgeClass(log.severity)}>
                          {log.severity}
                        </span>
                      </td>
                      <td>
                        <strong style={{ display: "block", fontSize: "0.88rem" }}>
                          {formatActionLabel(log.action)}
                        </strong>
                        <span className="field-hint" style={{ textTransform: "capitalize" }}>
                          {log.category}
                        </span>
                      </td>
                      <td>
                        <strong style={{ display: "block", fontSize: "0.88rem" }}>
                          {log.actorName}
                        </strong>
                        <span className="field-hint">
                          {log.actorRole}
                          {log.actorEmail ? ` · ${log.actorEmail}` : ""}
                        </span>
                      </td>
                      <td style={{ maxWidth: 360 }}>
                        {log.targetLabel && (
                          <strong style={{ display: "block", fontSize: "0.88rem" }}>
                            {log.targetLabel}
                          </strong>
                        )}
                        <span className="field-hint">{log.details || "—"}</span>
                      </td>
                      <td style={{ fontSize: "0.82rem", fontFamily: "monospace" }}>
                        {log.ipAddress || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mobile-cards-list" style={{ padding: 12 }}>
              {logs.map((log) => (
                <article className="mobile-data-card" key={`m-${log._id}`}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                    <span className={getSeverityBadgeClass(log.severity)}>
                      {log.severity}
                    </span>
                    <span className="field-hint">{formatTimestamp(log.createdAt)}</span>
                  </div>
                  <strong>{formatActionLabel(log.action)}</strong>
                  <span className="field-hint">
                    By {log.actorName} ({log.actorRole}) · {log.category}
                  </span>
                  {log.targetLabel && (
                    <span style={{ fontSize: "0.88rem", fontWeight: 600 }}>
                      {log.targetLabel}
                    </span>
                  )}
                  {log.details && <span className="field-hint">{log.details}</span>}
                </article>
              ))}
            </div>
          </>
        )}

        {pagination.totalPages > 1 && (
          <div style={{ padding: "12px 18px", borderTop: "1px solid var(--border)" }}>
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              totalItems={pagination.total}
              pageSize={pagination.limit}
              onPageChange={(nextPage) => {
                setPage(nextPage);
                fetchLogs(nextPage, { category, severity, search });
              }}
            />
          </div>
        )}
      </section>
    </div>
  );
}

export default AuditLogs;
