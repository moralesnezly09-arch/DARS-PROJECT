import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api, { getAssetUrl } from "../api/axios";
import { useAuth } from "../context/AuthContext";
import Pagination, { usePagination } from "../components/Pagination";
import ColloquiumEventModal from "../components/ColloquiumEventModal";
import ColloquiumEvalModal from "../components/ColloquiumEvalModal";
import {
  formatColloquiumDate,
  getDateParts,
  getEntryMetrics,
  getModalityLabel,
  getStatusBadgeClass,
  getStatusLabel,
  sortEventsForAttendees,
} from "../utils/colloquiumHelpers";
import {
  EditIcon,
  ExternalIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from "../components/Icons";

const EMPTY_EVENT = {
  title: "",
  theme: "",
  academicYear: "2025-2026",
  semester: "1st Semester",
  eventDate: "",
  eventTime: "8:00 AM – 5:00 PM",
  modality: "onsite",
  venue: "",
  meetingLink: "",
  audience: "CICS Faculty & Students (BSIT / BSIS)",
  guidelines: "",
  description: "",
  status: "upcoming",
  reviewers: [],
  entries: [],
};

function Colloquium() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const isFaculty = user?.role === "faculty";
  const canEvaluate = isAdmin || isFaculty;
  const currentUserId = String(user?.id || user?._id || "");

  const [events, setEvents] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [paperOptions, setPaperOptions] = useState([]);
  const [semesters, setSemesters] = useState([
    "1st Semester",
    "2nd Semester",
    "Summer",
  ]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedEventId, setSelectedEventId] = useState("");
  const [expandedFeedbackIds, setExpandedFeedbackIds] = useState({});
  const [expandedQaIds, setExpandedQaIds] = useState({});
  const [commentDrafts, setCommentDrafts] = useState({});
  const [postingCommentId, setPostingCommentId] = useState("");
  const [rsvpLoadingId, setRsvpLoadingId] = useState("");
  const [showAttendees, setShowAttendees] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  // Event modal (admin only)
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_EVENT);
  const [selectedPaperId, setSelectedPaperId] = useState("");
  const [presenterName, setPresenterName] = useState("");
  const [scheduleSlot, setScheduleSlot] = useState("");
  const [savingEvent, setSavingEvent] = useState(false);
  const [eventModalError, setEventModalError] = useState("");

  // Evaluation rubric modal (faculty / admin)
  const [evalTarget, setEvalTarget] = useState(null);
  const [useRubric, setUseRubric] = useState(true);
  const [techScore, setTechScore] = useState(36);
  const [methodScore, setMethodScore] = useState(32);
  const [presentScore, setPresentScore] = useState(22);
  const [score, setScore] = useState("90");
  const [recommendation, setRecommendation] = useState("approve");
  const [comments, setComments] = useState("");
  const [savingEval, setSavingEval] = useState(false);
  const [evalError, setEvalError] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");
      const calls = [api.get("/colloquium"), api.get("/settings/academic")];
      if (isAdmin) {
        calls.push(api.get("/users/faculty"));
        calls.push(api.get("/papers/review/queue"));
      }
      const results = await Promise.allSettled(calls);

      if (results[0].status === "fulfilled") {
        setEvents(
          Array.isArray(results[0].value.data) ? results[0].value.data : []
        );
      } else {
        setError(
          results[0].reason?.response?.data?.message ||
            "Unable to load colloquium events."
        );
      }

      if (
        results[1]?.status === "fulfilled" &&
        Array.isArray(results[1].value.data?.semesters) &&
        results[1].value.data.semesters.length > 0
      ) {
        setSemesters(results[1].value.data.semesters);
      }

      if (isAdmin) {
        if (results[2]?.status === "fulfilled") {
          setFacultyList(
            Array.isArray(results[2].value.data) ? results[2].value.data : []
          );
        }
        if (results[3]?.status === "fulfilled") {
          setPaperOptions(
            Array.isArray(results[3].value.data) ? results[3].value.data : []
          );
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [isAdmin]);

  const sortedEvents = useMemo(() => sortEventsForAttendees(events), [events]);

  const counts = useMemo(
    () => ({
      all: events.length,
      upcoming: events.filter((e) => e.status === "upcoming").length,
      ongoing: events.filter((e) => e.status === "ongoing").length,
      completed: events.filter((e) => e.status === "completed").length,
    }),
    [events]
  );

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortedEvents.filter((ev) => {
      if (statusFilter !== "all" && ev.status !== statusFilter) return false;
      if (!q) return true;
      const inTitle = (ev.title || "").toLowerCase().includes(q);
      const inTheme = (ev.theme || "").toLowerCase().includes(q);
      const inVenue = (ev.venue || "").toLowerCase().includes(q);
      const inEntries = (ev.entries || []).some(
        (entry) =>
          (entry.paper?.title || "").toLowerCase().includes(q) ||
          (entry.presenterName || "").toLowerCase().includes(q)
      );
      return inTitle || inTheme || inVenue || inEntries;
    });
  }, [sortedEvents, statusFilter, search]);

  const {
    page,
    setPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems: paginatedEvents,
  } = usePagination(filteredEvents, 6, `${statusFilter}|${search}`);

  useEffect(() => {
    if (paginatedEvents.length === 0) {
      setSelectedEventId("");
      return;
    }
    if (!paginatedEvents.some((ev) => ev._id === selectedEventId)) {
      setSelectedEventId(paginatedEvents[0]._id);
    }
  }, [paginatedEvents, selectedEventId]);

  const activeEvent = useMemo(
    () =>
      paginatedEvents.find((ev) => ev._id === selectedEventId) ||
      paginatedEvents[0] ||
      null,
    [paginatedEvents, selectedEventId]
  );

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_EVENT);
    setEventModalError("");
    setEventModalOpen(true);
  };

  const openEditModal = (ev) => {
    setEditingId(ev._id);
    setForm({
      title: ev.title || "",
      theme: ev.theme || "",
      academicYear: ev.academicYear || "",
      semester: ev.semester || "1st Semester",
      eventDate: ev.eventDate ? String(ev.eventDate).slice(0, 10) : "",
      eventTime: ev.eventTime || "",
      modality: ev.modality || "onsite",
      venue: ev.venue || "",
      meetingLink: ev.meetingLink || "",
      audience: ev.audience || "CICS Faculty & Students (BSIT / BSIS)",
      guidelines: ev.guidelines || "",
      description: ev.description || "",
      status: ev.status || "upcoming",
      reviewers: (ev.reviewers || []).map((r) => r._id || r),
      entries: (ev.entries || []).map((entry) => ({
        paper: entry.paper?._id || entry.paper,
        paperTitle: entry.paper?.title || "Research Paper",
        presenterName: entry.presenterName || "",
        scheduleSlot: entry.scheduleSlot || "",
      })),
    });
    setEventModalError("");
    setEventModalOpen(true);
  };

  const handleAddEntry = () => {
    if (!selectedPaperId || form.entries.some((e) => e.paper === selectedPaperId)) {
      return;
    }
    const foundPaper = paperOptions.find((p) => p._id === selectedPaperId);
    setForm((prev) => ({
      ...prev,
      entries: [
        ...prev.entries,
        {
          paper: selectedPaperId,
          paperTitle: foundPaper?.title || "Selected Research",
          presenterName: presenterName.trim() || foundPaper?.author || "",
          scheduleSlot: scheduleSlot.trim(),
        },
      ],
    }));
    setSelectedPaperId("");
    setPresenterName("");
    setScheduleSlot("");
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.eventDate) {
      setEventModalError("Event title and date are required.");
      return;
    }
    try {
      setSavingEvent(true);
      setEventModalError("");
      const payload = {
        ...form,
        entries: form.entries.map(
          ({ paper, presenterName: pName, scheduleSlot: slot }) => ({
            paper,
            presenterName: pName,
            scheduleSlot: slot,
          })
        ),
      };
      if (editingId) {
        const res = await api.put(`/colloquium/${editingId}`, payload);
        setFeedback(res.data?.message || "Colloquium updated.");
      } else {
        const res = await api.post("/colloquium", payload);
        setFeedback(res.data?.message || "Colloquium created.");
        if (res.data?.event?._id) setSelectedEventId(res.data.event._id);
      }
      setEventModalOpen(false);
      await loadData();
    } catch (err) {
      setEventModalError(
        err.response?.data?.message || "Unable to save colloquium event."
      );
    } finally {
      setSavingEvent(false);
    }
  };

  const handleDeleteEvent = async (ev) => {
    if (!window.confirm(`Delete "${ev.title}"?`)) return;
    try {
      await api.delete(`/colloquium/${ev._id}`);
      setFeedback("Colloquium event deleted.");
      await loadData();
    } catch (err) {
      window.alert(err.response?.data?.message || "Unable to delete event.");
    }
  };

  const openEvalModal = (eventId, entry) => {
    const myEval = (entry.evaluations || []).find(
      (ev) => String(ev.reviewer) === currentUserId
    );
    setEvalTarget({ eventId, entry });
    setScore(String(myEval ? Number(myEval.score || 90) : 90));
    setUseRubric(!myEval);
    setTechScore(36);
    setMethodScore(32);
    setPresentScore(22);
    setRecommendation(myEval?.recommendation || "approve");
    setComments(myEval?.comments || "");
    setEvalError("");
  };

  const rubricTotal =
    Math.min(40, Math.max(0, Number(techScore || 0))) +
    Math.min(35, Math.max(0, Number(methodScore || 0))) +
    Math.min(25, Math.max(0, Number(presentScore || 0)));

  const handleSubmitEval = async (e) => {
    e.preventDefault();
    if (!evalTarget) return;
    const finalScore = useRubric ? rubricTotal : Number(score);
    if (Number.isNaN(finalScore) || finalScore < 0 || finalScore > 100) {
      setEvalError("Score must be between 0 and 100.");
      return;
    }
    try {
      setSavingEval(true);
      setEvalError("");
      const res = await api.post(
        `/colloquium/${evalTarget.eventId}/entries/${evalTarget.entry._id}/evaluate`,
        { score: finalScore, recommendation, comments: comments.trim() }
      );
      setFeedback(res.data?.message || "Evaluation saved.");
      setEvalTarget(null);
      await loadData();
    } catch (err) {
      setEvalError(
        err.response?.data?.message || "Unable to save evaluation."
      );
    } finally {
      setSavingEval(false);
    }
  };

  const activeEntries = Array.isArray(activeEvent?.entries)
    ? activeEvent.entries
    : [];
  const activeHighestAvg = activeEntries.reduce((best, entry) => {
    const { avgScore } = getEntryMetrics(entry);
    return avgScore !== null && avgScore > best ? avgScore : best;
  }, -1);

  const activeAttendees = Array.isArray(activeEvent?.attendees)
    ? activeEvent.attendees.filter((a) => a && a.user)
    : [];
  const isAttendingActive = activeAttendees.some(
    (a) => String(a.user?._id || a.user) === currentUserId
  );

  const handleToggleRsvp = async (eventId) => {
    try {
      setRsvpLoadingId(eventId);
      setError("");
      setFeedback("");
      const res = await api.post(`/colloquium/${eventId}/rsvp`);
      if (res.data?.event) {
        setEvents((prev) =>
          prev.map((ev) => (ev._id === eventId ? res.data.event : ev))
        );
      }
      setFeedback(res.data?.message || "Attendance updated.");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update attendance RSVP."
      );
    } finally {
      setRsvpLoadingId("");
    }
  };

  const handlePostComment = async (eventId, entryId) => {
    const draft = String(commentDrafts[entryId] || "").trim();
    if (!draft) return;
    try {
      setPostingCommentId(entryId);
      setError("");
      const res = await api.post(
        `/colloquium/${eventId}/entries/${entryId}/comments`,
        { message: draft }
      );
      if (res.data?.event) {
        setEvents((prev) =>
          prev.map((ev) => (ev._id === eventId ? res.data.event : ev))
        );
      }
      setCommentDrafts((prev) => ({ ...prev, [entryId]: "" }));
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to post Q&A comment."
      );
    } finally {
      setPostingCommentId("");
    }
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">CICS Research Congress</span>
          <h2>Colloquium Events & Schedule</h2>
          <p className="page-subtitle">
            Browse CICS colloquium events, venues, faculty panelists, and presentation time slots.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={openCreateModal}
          >
            <PlusIcon size={17} />
            <span>New Colloquium Event</span>
          </button>
        )}
      </div>

      <section className="filter-toolbar">
        <div className="colloquium-toolbar-row">
          <div className="tabs-bar">
            {[
              { key: "all", label: `All (${counts.all})` },
              { key: "ongoing", label: `Ongoing (${counts.ongoing})` },
              { key: "upcoming", label: `Upcoming (${counts.upcoming})` },
              { key: "completed", label: `Completed (${counts.completed})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                className={`tab-btn ${statusFilter === tab.key ? "is-active" : ""}`}
                onClick={() => setStatusFilter(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="colloquium-search-wrap">
            <SearchIcon size={16} />
            <input
              type="search"
              className="input colloquium-search-input"
              placeholder="Search event, venue, study, or presenter..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search colloquium events"
            />
          </div>
        </div>
      </section>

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
          <p className="field-hint">Loading colloquium events...</p>
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="empty-box">
          <h3>No Colloquium Events Found</h3>
          <p>
            {isAdmin && events.length === 0
              ? "Create a CICS Research Colloquium event and assign faculty reviewers."
              : "Try switching status filters or clearing your search."}
          </p>
        </div>
      ) : (
        <div className="colloquium-hub">
          <aside className="colloquium-directory" aria-label="Colloquium events list">
            <div className="colloquium-directory-head">
              <h3>Events Directory</h3>
              <span className="field-hint">{filteredEvents.length} events</span>
            </div>

            <div className="colloquium-directory-list">
              {paginatedEvents.map((ev) => {
                const { month, day } = getDateParts(ev.eventDate);
                const selected = activeEvent?._id === ev._id;
                const entryCount = (ev.entries || []).length;
                const panelCount = (ev.reviewers || []).length;
                const attendeeCount = (ev.attendees || []).filter((a) => a && a.user).length;
                const isGoing = (ev.attendees || []).some(
                  (a) => String(a?.user?._id || a?.user) === currentUserId
                );

                return (
                  <button
                    key={ev._id}
                    type="button"
                    className={`colloquium-event-item ${selected ? "is-selected" : ""}`}
                    onClick={() => setSelectedEventId(ev._id)}
                  >
                    <div className="colloquium-mini-date" aria-hidden="true">
                      <span>{month}</span>
                      <strong>{day}</strong>
                    </div>

                    <div className="colloquium-event-item-body">
                      <div className="colloquium-event-item-top">
                        <span className={`badge ${getStatusBadgeClass(ev.status)}`}>
                          {getStatusLabel(ev.status)}
                        </span>
                        {isGoing && (
                          <span className="badge badge-success">Attending</span>
                        )}
                        <span className="colloquium-ay-tag">
                          {getModalityLabel(ev.modality)}
                        </span>
                      </div>

                      <h4 className="colloquium-event-item-title">{ev.title}</h4>
                      <p className="colloquium-event-item-meta">
                        {ev.eventTime ? `Time: ${ev.eventTime}` : "Time TBA"}
                      </p>
                      <p className="colloquium-event-item-meta">
                        {ev.venue ? `Venue: ${ev.venue}` : "Venue TBD"}
                      </p>
                      <p className="colloquium-event-item-counts">
                        {entryCount} {entryCount === 1 ? "Presentation" : "Presentations"} ·{" "}
                        {panelCount} {panelCount === 1 ? "Panelist" : "Panelists"} ·{" "}
                        {attendeeCount} Attending
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div style={{ marginTop: 12 }}>
                <Pagination
                  page={page}
                  totalPages={totalPages}
                  totalItems={totalItems}
                  pageSize={pageSize}
                  onPageChange={setPage}
                  itemLabel="events"
                />
              </div>
            )}
          </aside>

          {activeEvent && (
            <section
              className="panel colloquium-program-panel"
              style={{ padding: 0, overflow: "hidden" }}
            >
              <div className="colloquium-banner">
                <div className="colloquium-date-box" aria-hidden="true">
                  <span>{getDateParts(activeEvent.eventDate).month}</span>
                  <strong>{getDateParts(activeEvent.eventDate).day}</strong>
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: "flex",
                      gap: 8,
                      alignItems: "center",
                      flexWrap: "wrap",
                      marginBottom: 8,
                    }}
                  >
                    <span className={`badge ${getStatusBadgeClass(activeEvent.status)}`}>
                      {getStatusLabel(activeEvent.status)}
                    </span>
                    <span className="colloquium-meta-pill">
                      {getModalityLabel(activeEvent.modality)}
                    </span>
                    {activeEvent.academicYear && (
                      <span className="colloquium-meta-pill">
                        AY {activeEvent.academicYear} · {activeEvent.semester}
                      </span>
                    )}
                  </div>

                  <h3 className="colloquium-title">{activeEvent.title}</h3>
                  {activeEvent.theme && (
                    <p className="colloquium-theme">&ldquo;{activeEvent.theme}&rdquo;</p>
                  )}
                  {activeEvent.description && (
                    <p className="colloquium-desc">{activeEvent.description}</p>
                  )}
                </div>

                <div style={{ display: "flex", gap: 8, flexShrink: 0, alignItems: "center", flexWrap: "wrap" }}>
                  {(activeEvent.status !== "completed" || isAttendingActive) && (
                    <button
                      type="button"
                      className={`btn btn-sm ${
                        isAttendingActive ? "btn-secondary" : "btn-primary"
                      }`}
                      disabled={rsvpLoadingId === activeEvent._id}
                      onClick={() => handleToggleRsvp(activeEvent._id)}
                    >
                      {rsvpLoadingId === activeEvent._id
                        ? "Saving..."
                        : isAttendingActive
                        ? "Attending ✓ (Cancel)"
                        : "Attend Meeting"}
                    </button>
                  )}
                  {isAdmin && (
                    <>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openEditModal(activeEvent)}
                      >
                        <EditIcon size={15} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        style={{ background: "rgba(255,255,255,0.92)" }}
                        onClick={() => handleDeleteEvent(activeEvent)}
                        aria-label={`Delete ${activeEvent.title}`}
                      >
                        <TrashIcon size={15} />
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="colloquium-logistics-strip">
                <div className="colloquium-logistics-cell">
                  <span>Date &amp; Time</span>
                  <strong>{formatColloquiumDate(activeEvent.eventDate)}</strong>
                  <small>{activeEvent.eventTime || "Time to be announced"}</small>
                </div>
                <div className="colloquium-logistics-cell">
                  <span>Venue &amp; Format</span>
                  <strong>{activeEvent.venue || "To be announced"}</strong>
                  <small>{getModalityLabel(activeEvent.modality)}</small>
                  {activeEvent.meetingLink && (
                    <a
                      href={activeEvent.meetingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="colloquium-join-link"
                    >
                      Join Online Session ↗
                    </a>
                  )}
                </div>
                <div className="colloquium-logistics-cell">
                  <span>Who Should Attend</span>
                  <strong>
                    {activeEvent.audience || "CICS Faculty & Students (BSIT / BSIS)"}
                  </strong>
                  <small>Open to college faculty &amp; student researchers</small>
                </div>
                <div className="colloquium-logistics-cell">
                  <span>Program Overview</span>
                  <strong>
                    {activeEntries.length}{" "}
                    {activeEntries.length === 1 ? "Presentation" : "Presentations"}
                  </strong>
                  <small>
                    {(activeEvent.reviewers || []).length}{" "}
                    {(activeEvent.reviewers || []).length === 1
                      ? "Faculty Panelist"
                      : "Faculty Panelists"}{" "}
                    · {activeAttendees.length} Attending
                  </small>
                </div>
              </div>

              <div className="colloquium-program-body">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                    flexWrap: "wrap",
                    padding: "10px 14px",
                    borderRadius: 10,
                    border: "1px solid var(--border)",
                    background: "var(--surface-muted, rgba(0, 0, 0, 0.02))",
                  }}
                >
                  <div>
                    <span className="colloquium-section-label">
                      Registered Attendees ({activeAttendees.length})
                    </span>
                    <p className="field-hint" style={{ margin: "2px 0 0" }}>
                      {activeAttendees.length === 0
                        ? "Be the first faculty or student to RSVP for this session."
                        : `${activeAttendees.length} faculty & student ${
                            activeAttendees.length === 1 ? "participant" : "participants"
                          } confirmed`}
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {activeAttendees.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setShowAttendees((prev) => !prev)}
                      >
                        {showAttendees ? "Hide Attendees" : "View Attendees"}
                      </button>
                    )}
                    {(activeEvent.status !== "completed" || isAttendingActive) && (
                      <button
                        type="button"
                        className={`btn btn-sm ${
                          isAttendingActive ? "btn-secondary" : "btn-primary"
                        }`}
                        disabled={rsvpLoadingId === activeEvent._id}
                        onClick={() => handleToggleRsvp(activeEvent._id)}
                      >
                        {isAttendingActive ? "Attending ✓" : "Attend Meeting"}
                      </button>
                    )}
                  </div>
                  {showAttendees && activeAttendees.length > 0 && (
                    <div style={{ width: "100%", display: "flex", gap: 8, flexWrap: "wrap", paddingTop: 6 }}>
                      {activeAttendees.map((att) => (
                        <span key={att.user?._id || att._id} className="colloquium-panelist-chip">
                          <strong>{att.user?.name || "Participant"}</strong>
                          <small>
                            · {att.user?.role === "faculty" ? "Faculty" : att.user?.program || att.user?.role}
                          </small>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                {activeEvent.guidelines && (
                  <div className="colloquium-guidelines-box">
                    <span className="colloquium-section-label">
                      Attendee Guidelines &amp; Reminders
                    </span>
                    <p style={{ margin: 0, fontSize: "0.88rem" }}>
                      {activeEvent.guidelines}
                    </p>
                  </div>
                )}

                <div className="colloquium-panelists-bar">
                  <span className="colloquium-section-label">
                    Panel of Evaluators
                  </span>
                  {(activeEvent.reviewers || []).length === 0 ? (
                    <span className="field-hint">
                      Faculty panelists have not been assigned yet.
                    </span>
                  ) : (
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {activeEvent.reviewers.map((r) => (
                        <span key={r._id || r.name} className="colloquium-panelist-chip">
                          <strong>{r.name}</strong>
                          {r.academicRank ? <small>· {r.academicRank}</small> : null}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="colloquium-schedule-section">
                  <div className="colloquium-schedule-head">
                    <div>
                      <span className="colloquium-section-label">
                        Event Program & Lineup
                      </span>
                      <h4 style={{ margin: "2px 0 0", fontSize: "1.05rem" }}>
                        Presentation Schedule
                      </h4>
                    </div>
                    <span className="field-hint">
                      {activeEntries.length} scheduled{" "}
                      {activeEntries.length === 1 ? "entry" : "entries"}
                    </span>
                  </div>

                  {activeEntries.length === 0 ? (
                    <div className="empty-box" style={{ padding: "26px 18px" }}>
                      <p style={{ margin: 0 }}>
                        No research presentations scheduled for this event yet.
                      </p>
                    </div>
                  ) : (
                    <div className="colloquium-schedule-list">
                      {activeEntries.map((entry, idx) => {
                        const { evals, avgScore } = getEntryMetrics(entry);
                        const isTopRated =
                          activeHighestAvg > 0 && avgScore === activeHighestAvg;
                        const myEval = evals.find(
                          (item) => String(item.reviewer) === currentUserId
                        );
                        const pdfUrl = entry.paper?.filePath
                          ? getAssetUrl(entry.paper.filePath)
                          : "";
                        const feedbackOpen = Boolean(expandedFeedbackIds[entry._id]);
                        const qaList = Array.isArray(entry.audienceComments)
                          ? entry.audienceComments
                          : [];
                        const qaOpen = Boolean(expandedQaIds[entry._id]);

                        return (
                          <article
                            key={entry._id}
                            className={`colloquium-schedule-row ${
                              isTopRated ? "is-top-rated" : ""
                            }`}
                          >
                            <div className="colloquium-slot-col">
                              <span className="colloquium-slot-order">
                                Session #{idx + 1}
                              </span>
                              <strong className="colloquium-slot-time">
                                {entry.scheduleSlot || "Time TBD"}
                              </strong>
                            </div>

                            <div className="colloquium-study-col">
                              <div className="colloquium-study-badges">
                                {entry.paper?.course && (
                                  <span className="badge badge-maroon">
                                    {entry.paper.course}
                                  </span>
                                )}
                                {isTopRated && (
                                  <span className="badge badge-gold">
                                    Top Rated Study
                                  </span>
                                )}
                                {avgScore !== null && (
                                  <span className="badge">
                                    Panel Avg: {avgScore}/100 ({evals.length})
                                  </span>
                                )}
                                {myEval && (
                                  <span className="badge badge-success">
                                    Your Score: {myEval.score}/100
                                  </span>
                                )}
                              </div>

                              <h5 className="colloquium-study-title">
                                {entry.paper?.title || "Untitled Study"}
                              </h5>

                              <p className="field-hint" style={{ margin: 0 }}>
                                <strong>Presenter:</strong>{" "}
                                {entry.presenterName || entry.paper?.author || "TBD"}
                                {entry.paper?.year ? ` · ${entry.paper.year}` : ""}
                              </p>

                              {evals.length > 0 && (
                                <div style={{ marginTop: 8 }}>
                                  <button
                                    type="button"
                                    className="btn-link"
                                    onClick={() =>
                                      setExpandedFeedbackIds((prev) => ({
                                        ...prev,
                                        [entry._id]: !prev[entry._id],
                                      }))
                                    }
                                  >
                                    {feedbackOpen
                                      ? "Hide Panel Feedback"
                                      : `View Panel Feedback (${evals.length})`}
                                  </button>

                                  {feedbackOpen && (
                                    <div
                                      className="colloquium-evals-list"
                                      style={{ marginTop: 8 }}
                                    >
                                      {evals.map((item) => (
                                        <div
                                          key={item._id || item.reviewer}
                                          className="colloquium-eval-row"
                                        >
                                          <div
                                            style={{
                                              display: "flex",
                                              justifyContent: "space-between",
                                              gap: 8,
                                              flexWrap: "wrap",
                                            }}
                                          >
                                            <strong>
                                              {item.reviewerName || "Faculty Panelist"}
                                            </strong>
                                            <span className="field-hint">
                                              <strong>{item.score}/100</strong> ·{" "}
                                              <span style={{ textTransform: "capitalize" }}>
                                                {item.recommendation}
                                              </span>
                                            </span>
                                          </div>
                                          {item.comments && (
                                            <p
                                              className="field-hint"
                                              style={{ margin: "3px 0 0" }}
                                            >
                                              &ldquo;{item.comments}&rdquo;
                                            </p>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}

                              <div style={{ marginTop: 8 }}>
                                <button
                                  type="button"
                                  className="btn-link"
                                  onClick={() =>
                                    setExpandedQaIds((prev) => ({
                                      ...prev,
                                      [entry._id]: !prev[entry._id],
                                    }))
                                  }
                                >
                                  {qaOpen
                                    ? "Hide Session Q&A"
                                    : `Session Q&A / Comments (${qaList.length})`}
                                </button>

                                {qaOpen && (
                                  <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 8 }}>
                                    {qaList.length === 0 ? (
                                      <span className="field-hint">
                                        No questions or audience comments yet. Ask the first question below!
                                      </span>
                                    ) : (
                                      <div className="colloquium-evals-list">
                                        {qaList.map((q) => (
                                          <div key={q._id} className="colloquium-eval-row">
                                            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                                              <strong>
                                                {q.authorName}{" "}
                                                <span className="field-hint" style={{ fontWeight: 500 }}>
                                                  ({q.authorRole}
                                                  {q.authorProgram ? ` · ${q.authorProgram}` : ""})
                                                </span>
                                              </strong>
                                              <span className="field-hint">
                                                {formatColloquiumDate(q.createdAt)}
                                              </span>
                                            </div>
                                            <p style={{ margin: "4px 0 0", fontSize: "0.88rem" }}>
                                              {q.message}
                                            </p>
                                          </div>
                                        ))}
                                      </div>
                                    )}

                                    <div style={{ display: "flex", gap: 8 }}>
                                      <input
                                        type="text"
                                        className="input"
                                        placeholder="Ask a question or leave feedback for the presenter..."
                                        value={commentDrafts[entry._id] || ""}
                                        onChange={(e) =>
                                          setCommentDrafts((prev) => ({
                                            ...prev,
                                            [entry._id]: e.target.value,
                                          }))
                                        }
                                        maxLength={500}
                                      />
                                      <button
                                        type="button"
                                        className="btn btn-primary btn-sm"
                                        disabled={
                                          postingCommentId === entry._id ||
                                          !String(commentDrafts[entry._id] || "").trim()
                                        }
                                        onClick={() =>
                                          handlePostComment(activeEvent._id, entry._id)
                                        }
                                      >
                                        {postingCommentId === entry._id ? "Posting..." : "Post"}
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="colloquium-row-actions">
                              {pdfUrl &&
                                (isAdmin ||
                                  isFaculty ||
                                  entry.paper?.status === "approved") && (
                                  <a
                                    href={pdfUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn btn-secondary btn-sm"
                                  >
                                    <ExternalIcon size={14} />
                                    <span>PDF</span>
                                  </a>
                                )}
                              {entry.paper?._id &&
                                entry.paper?.status === "approved" && (
                                  <Link
                                    to={`/papers/${entry.paper._id}`}
                                    className="btn btn-secondary btn-sm"
                                  >
                                    Details
                                  </Link>
                                )}
                              {canEvaluate && (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => openEvalModal(activeEvent._id, entry)}
                                >
                                  {myEval ? "Update Score" : "Evaluate"}
                                </button>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {isAdmin && (
        <ColloquiumEventModal
          open={eventModalOpen}
          editingId={editingId}
          form={form}
          setForm={setForm}
          semesters={semesters}
          facultyList={facultyList}
          paperOptions={paperOptions}
          selectedPaperId={selectedPaperId}
          setSelectedPaperId={setSelectedPaperId}
          presenterName={presenterName}
          setPresenterName={setPresenterName}
          scheduleSlot={scheduleSlot}
          setScheduleSlot={setScheduleSlot}
          onToggleReviewer={(reviewerId) =>
            setForm((prev) => ({
              ...prev,
              reviewers: prev.reviewers.includes(reviewerId)
                ? prev.reviewers.filter((id) => id !== reviewerId)
                : [...prev.reviewers, reviewerId],
            }))
          }
          onAddEntry={handleAddEntry}
          onSubmit={handleSaveEvent}
          onClose={() => setEventModalOpen(false)}
          saving={savingEvent}
          error={eventModalError}
        />
      )}

      {canEvaluate && (
        <ColloquiumEvalModal
          evalTarget={evalTarget}
          useRubric={useRubric}
          setUseRubric={setUseRubric}
          techScore={techScore}
          setTechScore={setTechScore}
          methodScore={methodScore}
          setMethodScore={setMethodScore}
          presentScore={presentScore}
          setPresentScore={setPresentScore}
          rubricTotal={rubricTotal}
          score={score}
          setScore={setScore}
          recommendation={recommendation}
          setRecommendation={setRecommendation}
          comments={comments}
          setComments={setComments}
          saving={savingEval}
          error={evalError}
          onSubmit={handleSubmitEval}
          onClose={() => setEvalTarget(null)}
        />
      )}
    </div>
  );
}

export default Colloquium;
