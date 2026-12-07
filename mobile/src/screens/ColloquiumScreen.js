import React, { useEffect, useState } from "react";
import {
  Alert,
  ImageBackground,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import api from "../api";
import { useApp } from "../context/AuthContext";
import {
  formatDate,
  getColloquiumDateParts,
  openExternalAsset,
  sortColloquiumEvents,
} from "../utils/mobileHelpers";
import {
  AlertBox,
  Badge,
  Button,
  Card,
  EmptyBox,
  InputField,
  PageScroll,
  PaginationBar,
  SectionHeader,
  usePagination,
} from "../components/UI";

const SIDEBAR_BG = require("../../assets/sidebar-bg.png");

function getModalityText(modality) {
  if (modality === "online") return "Online / Virtual";
  if (modality === "hybrid") return "Hybrid Event";
  return "On-Site (In-Person)";
}

export function ColloquiumScreen() {
  const { user, colors } = useApp();
  const isAdmin = user?.role === "admin";
  const isFaculty = user?.role === "faculty";
  const canEvaluate = isAdmin || isFaculty;
  const currentUserId = String(user?.id || user?._id || "");

  const [events, setEvents] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [paperOptions, setPaperOptions] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [expandedFeedbackIds, setExpandedFeedbackIds] = useState({});
  const [expandedQaIds, setExpandedQaIds] = useState({});
  const [commentDrafts, setCommentDrafts] = useState({});
  const [postingCommentId, setPostingCommentId] = useState("");
  const [rsvpLoadingId, setRsvpLoadingId] = useState("");
  const [showAttendees, setShowAttendees] = useState(false);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  // Admin Create/Edit event modal
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [evTitle, setEvTitle] = useState("");
  const [evTheme, setEvTheme] = useState("");
  const [evDate, setEvDate] = useState("");
  const [evTime, setEvTime] = useState("8:00 AM – 5:00 PM");
  const [evModality, setEvModality] = useState("onsite");
  const [evVenue, setEvVenue] = useState("");
  const [evMeetingLink, setEvMeetingLink] = useState("");
  const [evAudience, setEvAudience] = useState("CICS Faculty & Students (BSIT / BSIS)");
  const [evGuidelines, setEvGuidelines] = useState("");
  const [evAy, setEvAy] = useState("2025-2026");
  const [evSemester, setEvSemester] = useState("1st Semester");
  const [evStatus, setEvStatus] = useState("upcoming");
  const [evReviewers, setEvReviewers] = useState([]);
  const [evEntries, setEvEntries] = useState([]);
  const [selectedPaperId, setSelectedPaperId] = useState("");
  const [scheduleSlot, setScheduleSlot] = useState("");
  const [savingEv, setSavingEv] = useState(false);

  // Evaluation modal
  const [evalTarget, setEvalTarget] = useState(null);
  const [score, setScore] = useState("90");
  const [recommendation, setRecommendation] = useState("approve");
  const [comments, setComments] = useState("");
  const [savingEval, setSavingEval] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      setError("");
      const calls = [api.get("/colloquium")];
      if (isAdmin) {
        calls.push(api.get("/users/faculty"));
        calls.push(api.get("/papers/review/queue"));
      }
      const results = await Promise.allSettled(calls);
      if (results[0].status === "fulfilled") {
        setEvents(Array.isArray(results[0].value.data) ? results[0].value.data : []);
      } else {
        setError(
          results[0].reason?.response?.data?.message || "Unable to load colloquiums."
        );
      }
      if (isAdmin) {
        if (results[1]?.status === "fulfilled") {
          setFacultyList(Array.isArray(results[1].value.data) ? results[1].value.data : []);
        }
        if (results[2]?.status === "fulfilled") {
          setPaperOptions(Array.isArray(results[2].value.data) ? results[2].value.data : []);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [isAdmin]);

  const sortedEvents = sortColloquiumEvents(events);
  const queryLower = searchQuery.trim().toLowerCase();
  const filteredEvents = sortedEvents.filter((ev) => {
    if (statusFilter !== "all" && ev.status !== statusFilter) return false;
    if (!queryLower) return true;
    const inTitle = (ev.title || "").toLowerCase().includes(queryLower);
    const inTheme = (ev.theme || "").toLowerCase().includes(queryLower);
    const inVenue = (ev.venue || "").toLowerCase().includes(queryLower);
    const inEntries = (ev.entries || []).some(
      (entry) =>
        (entry.paper?.title || "").toLowerCase().includes(queryLower) ||
        (entry.presenterName || "").toLowerCase().includes(queryLower)
    );
    return inTitle || inTheme || inVenue || inEntries;
  });

  const {
    page: evPage,
    setPage: setEvPage,
    totalPages: evTotalPages,
    totalItems: evTotalItems,
    pageSize: evPageSize,
    paginatedItems: paginatedEvents,
  } = usePagination(filteredEvents, 6, `${statusFilter}|${searchQuery}`);

  const selectedEvent = selectedEventId
    ? events.find((e) => e._id === selectedEventId) || null
    : null;

  const openCreateModal = () => {
    setEditingId(null);
    setEvTitle("");
    setEvTheme("");
    setEvDate("");
    setEvTime("8:00 AM – 5:00 PM");
    setEvModality("onsite");
    setEvVenue("");
    setEvMeetingLink("");
    setEvAudience("CICS Faculty & Students (BSIT / BSIS)");
    setEvGuidelines("");
    setEvAy("2025-2026");
    setEvSemester("1st Semester");
    setEvStatus("upcoming");
    setEvReviewers([]);
    setEvEntries([]);
    setEventModalOpen(true);
  };

  const openEditModal = (ev) => {
    setEditingId(ev._id);
    setEvTitle(ev.title || "");
    setEvTheme(ev.theme || "");
    setEvDate(ev.eventDate ? String(ev.eventDate).slice(0, 10) : "");
    setEvTime(ev.eventTime || "");
    setEvModality(ev.modality || "onsite");
    setEvVenue(ev.venue || "");
    setEvMeetingLink(ev.meetingLink || "");
    setEvAudience(ev.audience || "CICS Faculty & Students (BSIT / BSIS)");
    setEvGuidelines(ev.guidelines || "");
    setEvAy(ev.academicYear || "2025-2026");
    setEvSemester(ev.semester || "1st Semester");
    setEvStatus(ev.status || "upcoming");
    setEvReviewers((ev.reviewers || []).map((r) => r._id || r));
    setEvEntries(
      (ev.entries || []).map((entry) => ({
        paper: entry.paper?._id || entry.paper,
        paperTitle: entry.paper?.title || "Research Paper",
        presenterName: entry.presenterName || entry.paper?.author || "",
        scheduleSlot: entry.scheduleSlot || "",
      }))
    );
    setEventModalOpen(true);
  };

  const handleSaveEvent = async () => {
    if (!evTitle.trim() || !evDate.trim()) {
      setError("Title and Event Date (YYYY-MM-DD) are required.");
      return;
    }
    try {
      setSavingEv(true);
      const payload = {
        title: evTitle.trim(),
        theme: evTheme.trim(),
        eventDate: evDate.trim(),
        eventTime: evTime.trim(),
        modality: evModality,
        venue: evVenue.trim(),
        meetingLink: evMeetingLink.trim(),
        audience: evAudience.trim(),
        guidelines: evGuidelines.trim(),
        academicYear: evAy.trim(),
        semester: evSemester,
        status: evStatus,
        reviewers: evReviewers,
        entries: evEntries.map(({ paper, presenterName: pName, scheduleSlot: slot }) => ({
          paper,
          presenterName: pName,
          scheduleSlot: slot,
        })),
      };
      if (editingId) {
        await api.put(`/colloquium/${editingId}`, payload);
        setFeedback("Colloquium event updated.");
      } else {
        await api.post("/colloquium", payload);
        setFeedback("Colloquium event created.");
      }
      setEventModalOpen(false);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save event.");
    } finally {
      setSavingEv(false);
    }
  };

  const confirmDeleteEvent = (ev) => {
    const run = async () => {
      await api.delete(`/colloquium/${ev._id}`);
      setFeedback("Colloquium event deleted.");
      if (selectedEventId === ev._id) setSelectedEventId(null);
      await load();
    };
    if (Platform.OS === "web") {
      if (window.confirm(`Delete "${ev.title}"?`)) run();
      return;
    }
    Alert.alert("Delete Colloquium", `Delete "${ev.title}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: run },
    ]);
  };

  const submitEvaluation = async () => {
    if (!evalTarget) return;
    try {
      setSavingEval(true);
      await api.post(
        `/colloquium/${evalTarget.eventId}/entries/${evalTarget.entry._id}/evaluate`,
        { score: Number(score), recommendation, comments }
      );
      setEvalTarget(null);
      setFeedback("Evaluation saved.");
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save evaluation.");
    } finally {
      setSavingEval(false);
    }
  };

  const toggleRsvp = async (eventId) => {
    try {
      setRsvpLoadingId(eventId);
      setError("");
      setFeedback("");
      const res = await api.post(`/colloquium/${eventId}/rsvp`);
      if (res.data?.event) {
        setEvents((prev) =>
          prev.map((item) => (item._id === eventId ? res.data.event : item))
        );
      }
      setFeedback(res.data?.message || "Attendance updated.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update attendance.");
    } finally {
      setRsvpLoadingId("");
    }
  };

  const postComment = async (eventId, entryId) => {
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
          prev.map((item) => (item._id === eventId ? res.data.event : item))
        );
      }
      setCommentDrafts((prev) => ({ ...prev, [entryId]: "" }));
    } catch (err) {
      setError(err.response?.data?.message || "Unable to post comment.");
    } finally {
      setPostingCommentId("");
    }
  };

  const renderEventProgram = (ev) => {
    const entries = ev.entries || [];
    const panelists = ev.reviewers || [];
    const attendees = (ev.attendees || []).filter((a) => a && a.user);
    const isAttending = attendees.some(
      (a) => String(a.user?._id || a.user) === currentUserId
    );
    const { month, day } = getColloquiumDateParts(ev.eventDate);
    const highestAvg = entries.reduce((best, item) => {
      const evs = item.evaluations || [];
      if (!evs.length) return best;
      const avg = Math.round(
        evs.reduce((s, x) => s + Number(x.score || 0), 0) / evs.length
      );
      return avg > best ? avg : best;
    }, -1);

    return (
      <>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <Button
            title="All Events"
            icon="arrow-back-outline"
            variant="secondary"
            small
            onPress={() => setSelectedEventId(null)}
          />
          <Badge
            label={String(ev.status || "upcoming").toUpperCase()}
            variant={
              ev.status === "ongoing"
                ? "success"
                : ev.status === "completed"
                ? "gold"
                : "maroon"
            }
          />
        </View>

        <Card style={{ padding: 0, overflow: "hidden", gap: 0 }}>
          <ImageBackground
            source={SIDEBAR_BG}
            resizeMode="cover"
            style={{ backgroundColor: "#1B3044" }}
          >
            <View style={{ backgroundColor: "rgba(21, 39, 58, 0.88)", padding: 16, gap: 8 }}>
              <View style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
                <View style={styles.dateBox}>
                  <Text style={{ fontSize: 10, fontWeight: "700", color: "#B4D1E6" }}>
                    {month}
                  </Text>
                  <Text style={{ fontSize: 20, fontWeight: "700", color: "#FFFFFF" }}>
                    {day}
                  </Text>
                </View>

                <View style={{ flex: 1, gap: 4 }}>
                  {ev.academicYear ? (
                    <Badge
                      label={`AY ${ev.academicYear} · ${ev.semester || "1st"}`}
                      variant="gold"
                    />
                  ) : null}
                  <Text style={{ fontWeight: "700", fontSize: 18, color: "#FFFFFF" }}>
                    {ev.title}
                  </Text>
                  {ev.theme ? (
                    <Text style={{ fontSize: 12.5, color: "#CFE3F2", fontStyle: "italic" }}>
                      "{ev.theme}"
                    </Text>
                  ) : null}
                </View>

                {isAdmin ? (
                  <View style={{ flexDirection: "row", gap: 6 }}>
                    <TouchableOpacity
                      onPress={() => openEditModal(ev)}
                      style={styles.bannerEditBtn}
                    >
                      <Ionicons name="create-outline" size={16} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => confirmDeleteEvent(ev)}
                      style={styles.bannerDeleteBtn}
                    >
                      <Ionicons name="trash-outline" size={16} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>

              {ev.description ? (
                <Text style={{ fontSize: 12.5, color: "rgba(235,243,250,0.9)" }}>
                  {ev.description}
                </Text>
              ) : null}
            </View>
          </ImageBackground>

          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              backgroundColor: colors.surfaceMuted,
              borderTopWidth: 1,
              borderColor: colors.border,
            }}
          >
            <View style={{ width: "50%", padding: 12, borderRightWidth: 1, borderBottomWidth: 1, borderColor: colors.border }}>
              <Text style={{ fontSize: 10, fontWeight: "700", color: colors.textMuted }}>
                DATE &amp; TIME
              </Text>
              <Text style={{ fontSize: 13, fontWeight: "700", color: colors.text, marginTop: 2 }}>
                {formatDate(ev.eventDate)}
              </Text>
              <Text style={{ fontSize: 11.5, color: colors.textMuted, marginTop: 1 }}>
                {ev.eventTime || "Time TBA"}
              </Text>
            </View>
            <View style={{ width: "50%", padding: 12, borderBottomWidth: 1, borderColor: colors.border }}>
              <Text style={{ fontSize: 10, fontWeight: "700", color: colors.textMuted }}>
                VENUE &amp; FORMAT
              </Text>
              <Text style={{ fontSize: 13, fontWeight: "700", color: colors.text, marginTop: 2 }}>
                {ev.venue || "To be announced"}
              </Text>
              <Text style={{ fontSize: 11.5, color: colors.textMuted, marginTop: 1 }}>
                {getModalityText(ev.modality)}
              </Text>
            </View>
            <View style={{ width: "50%", padding: 12, borderRightWidth: 1, borderColor: colors.border }}>
              <Text style={{ fontSize: 10, fontWeight: "700", color: colors.textMuted }}>
                WHO SHOULD ATTEND
              </Text>
              <Text style={{ fontSize: 12.5, fontWeight: "700", color: colors.text, marginTop: 2 }}>
                {ev.audience || "CICS Faculty & Students"}
              </Text>
            </View>
            <View style={{ width: "50%", padding: 12 }}>
              <Text style={{ fontSize: 10, fontWeight: "700", color: colors.textMuted }}>
                PROGRAM OVERVIEW
              </Text>
              <Text style={{ fontSize: 13, fontWeight: "700", color: colors.text, marginTop: 2 }}>
                {entries.length} {entries.length === 1 ? "Study" : "Studies"} ·{" "}
                {panelists.length} {panelists.length === 1 ? "Panelist" : "Panelists"} ·{" "}
                {attendees.length} Attending
              </Text>
            </View>
          </View>
        </Card>

        {(ev.status !== "completed" || isAttending) ? (
          <Button
            title={
              rsvpLoadingId === ev._id
                ? "Updating Attendance..."
                : isAttending
                ? "Attending ✓ (Tap to Cancel)"
                : "Attend Colloquium Meeting"
            }
            icon={isAttending ? "checkmark-circle-outline" : "person-add-outline"}
            variant={isAttending ? "secondary" : "primary"}
            loading={rsvpLoadingId === ev._id}
            onPress={() => toggleRsvp(ev._id)}
          />
        ) : null}

        <Card style={{ gap: 8 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <Text style={{ fontSize: 11, fontWeight: "700", color: colors.textMuted, letterSpacing: 0.6 }}>
              REGISTERED ATTENDEES ({attendees.length})
            </Text>
            {attendees.length > 0 ? (
              <TouchableOpacity onPress={() => setShowAttendees((prev) => !prev)}>
                <Text style={{ fontSize: 12, fontWeight: "700", color: colors.maroon }}>
                  {showAttendees ? "Hide List" : "View List"}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
          {attendees.length === 0 ? (
            <Text style={{ fontSize: 12.5, color: colors.textMuted }}>
              No faculty or student attendees yet. Tap "Attend Colloquium Meeting" to join!
            </Text>
          ) : showAttendees ? (
            <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
              {attendees.map((att) => (
                <View
                  key={att.user?._id || att._id}
                  style={[
                    styles.chip,
                    { backgroundColor: colors.surfaceMuted, borderColor: colors.borderStrong },
                  ]}
                >
                  <Text style={{ fontSize: 12, fontWeight: "700", color: colors.text }}>
                    {att.user?.name || "Participant"} ·{" "}
                    {att.user?.role === "faculty"
                      ? "Faculty"
                      : att.user?.program || att.user?.role}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={{ fontSize: 12.5, color: colors.textMuted }}>
              {attendees.length} confirmed faculty &amp; student{" "}
              {attendees.length === 1 ? "attendee" : "attendees"}.
            </Text>
          )}
        </Card>

        {ev.meetingLink ? (
          <Button
            title="Join Online Session Link"
            icon="videocam-outline"
            variant="secondary"
            onPress={() => openExternalAsset(ev.meetingLink)}
          />
        ) : null}

        {ev.guidelines ? (
          <Card style={{ gap: 4, borderLeftWidth: 4, borderLeftColor: colors.gold }}>
            <Text style={{ fontSize: 10.5, fontWeight: "700", color: colors.textMuted, letterSpacing: 0.5 }}>
              ATTENDEE GUIDELINES &amp; REMINDERS
            </Text>
            <Text style={{ fontSize: 12.5, color: colors.text }}>{ev.guidelines}</Text>
          </Card>
        ) : null}

        <Card style={{ gap: 8 }}>
          <Text style={{ fontSize: 11, fontWeight: "700", color: colors.textMuted, letterSpacing: 0.6 }}>
            PANEL OF EVALUATORS
          </Text>
          {panelists.length === 0 ? (
            <Text style={{ fontSize: 12.5, color: colors.textMuted }}>
              Faculty panelists have not been assigned yet.
            </Text>
          ) : (
            <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
              {panelists.map((r) => (
                <View
                  key={r._id || r.name}
                  style={[
                    styles.chip,
                    { backgroundColor: colors.surfaceMuted, borderColor: colors.borderStrong },
                  ]}
                >
                  <Text style={{ fontSize: 12, fontWeight: "700", color: colors.text }}>
                    {r.name}
                    {r.academicRank ? ` · ${r.academicRank}` : ""}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </Card>

        <SectionHeader
          title="Presentation Schedule"
          subtitle={`${entries.length} scheduled ${entries.length === 1 ? "presentation" : "presentations"}`}
        />

        {entries.length === 0 ? (
          <EmptyBox
            title="No Presentations Scheduled"
            description="Scheduled research presentations will appear here once added."
          />
        ) : (
          entries.map((entry, idx) => {
            const evals = entry.evaluations || [];
            const avg =
              evals.length > 0
                ? Math.round(
                    evals.reduce((s, item) => s + Number(item.score || 0), 0) /
                      evals.length
                  )
                : null;
            const isTop = highestAvg > 0 && avg === highestAvg;
            const myEval = evals.find(
              (item) => String(item.reviewer) === currentUserId
            );
            const feedbackOpen = Boolean(expandedFeedbackIds[entry._id]);
            const qaList = Array.isArray(entry.audienceComments)
              ? entry.audienceComments
              : [];
            const qaOpen = Boolean(expandedQaIds[entry._id]);

            return (
              <Card
                key={entry._id}
                style={{
                  borderLeftWidth: 4,
                  borderLeftColor: colors.maroon,
                  gap: 8,
                }}
              >
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <View style={{ flexDirection: "row", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                    <Badge
                      label={
                        entry.scheduleSlot
                          ? `${entry.scheduleSlot} · #${idx + 1}`
                          : `Session #${idx + 1}`
                      }
                      variant="maroon"
                    />
                    {entry.paper?.course ? <Badge label={entry.paper.course} /> : null}
                    {isTop ? <Badge label="Top Rated" variant="gold" /> : null}
                  </View>
                  {avg !== null ? (
                    <Text style={{ fontSize: 12, fontWeight: "700", color: colors.maroon }}>
                      Avg {avg}/100 ({evals.length})
                    </Text>
                  ) : null}
                </View>

                <Text style={{ fontWeight: "700", fontSize: 15, color: colors.text, lineHeight: 20 }}>
                  {entry.paper?.title || "Research Paper"}
                </Text>
                <Text style={{ fontSize: 12.5, color: colors.textMuted }}>
                  Presenter: {entry.presenterName || entry.paper?.author || "TBD"}
                </Text>

                {evals.length > 0 ? (
                  <View style={{ gap: 6 }}>
                    <TouchableOpacity
                      onPress={() =>
                        setExpandedFeedbackIds((prev) => ({
                          ...prev,
                          [entry._id]: !prev[entry._id],
                        }))
                      }
                    >
                      <Text style={{ fontSize: 12.5, fontWeight: "700", color: colors.maroon }}>
                        {feedbackOpen
                          ? "Hide Panel Feedback"
                          : `View Panel Feedback (${evals.length})`}
                      </Text>
                    </TouchableOpacity>

                    {feedbackOpen
                      ? evals.map((item) => (
                          <View
                            key={item._id || item.reviewer}
                            style={{
                              padding: 9,
                              borderRadius: 8,
                              backgroundColor: colors.surfaceMuted,
                              borderWidth: 1,
                              borderColor: colors.border,
                              gap: 2,
                            }}
                          >
                            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                              <Text style={{ fontSize: 12, fontWeight: "700", color: colors.text }}>
                                {item.reviewerName || "Faculty Panelist"}
                              </Text>
                              <Text style={{ fontSize: 12, fontWeight: "700", color: colors.maroon }}>
                                {item.score}/100 · {item.recommendation}
                              </Text>
                            </View>
                            {item.comments ? (
                              <Text style={{ fontSize: 12, color: colors.textMuted }}>
                                "{item.comments}"
                              </Text>
                            ) : null}
                          </View>
                        ))
                      : null}
                  </View>
                ) : null}

                <View style={{ gap: 6 }}>
                  <TouchableOpacity
                    onPress={() =>
                      setExpandedQaIds((prev) => ({
                        ...prev,
                        [entry._id]: !prev[entry._id],
                      }))
                    }
                  >
                    <Text style={{ fontSize: 12.5, fontWeight: "700", color: colors.maroon }}>
                      {qaOpen
                        ? "Hide Session Q&A"
                        : `Session Q&A / Questions (${qaList.length})`}
                    </Text>
                  </TouchableOpacity>

                  {qaOpen ? (
                    <View style={{ gap: 8 }}>
                      {qaList.length === 0 ? (
                        <Text style={{ fontSize: 12, color: colors.textMuted }}>
                          No questions or comments yet. Ask the presenter below!
                        </Text>
                      ) : (
                        qaList.map((q) => (
                          <View
                            key={q._id}
                            style={{
                              padding: 9,
                              borderRadius: 8,
                              backgroundColor: colors.surfaceMuted,
                              borderWidth: 1,
                              borderColor: colors.border,
                              gap: 2,
                            }}
                          >
                            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 6 }}>
                              <Text style={{ fontSize: 12, fontWeight: "700", color: colors.text }}>
                                {q.authorName} ({q.authorRole}
                                {q.authorProgram ? ` · ${q.authorProgram}` : ""})
                              </Text>
                              <Text style={{ fontSize: 11, color: colors.textMuted }}>
                                {formatDate(q.createdAt)}
                              </Text>
                            </View>
                            <Text style={{ fontSize: 12.5, color: colors.text }}>
                              {q.message}
                            </Text>
                          </View>
                        ))
                      )}

                      <View style={{ flexDirection: "row", gap: 8, alignItems: "flex-end" }}>
                        <View style={{ flex: 1 }}>
                          <InputField
                            value={commentDrafts[entry._id] || ""}
                            onChangeText={(txt) =>
                              setCommentDrafts((prev) => ({
                                ...prev,
                                [entry._id]: txt,
                              }))
                            }
                            placeholder="Ask a question or comment..."
                          />
                        </View>
                        <Button
                          title="Post"
                          small
                          loading={postingCommentId === entry._id}
                          onPress={() => postComment(ev._id, entry._id)}
                        />
                      </View>
                    </View>
                  ) : null}
                </View>

                <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", paddingTop: 2 }}>
                  {entry.paper?.filePath &&
                  (isAdmin || isFaculty || entry.paper?.status === "approved") ? (
                    <Button
                      title="Read PDF"
                      variant="secondary"
                      small
                      onPress={() => openExternalAsset(entry.paper.filePath)}
                    />
                  ) : null}
                  {canEvaluate ? (
                    <Button
                      title={myEval ? `Update Score (${myEval.score})` : "Evaluate"}
                      small
                      onPress={() => {
                        setEvalTarget({ eventId: ev._id, entry });
                        setScore(myEval ? String(myEval.score) : "90");
                        setRecommendation(myEval?.recommendation || "approve");
                        setComments(myEval?.comments || "");
                      }}
                    />
                  ) : null}
                </View>
              </Card>
            );
          })
        )}
      </>
    );
  };

  return (
    <PageScroll>
      <AlertBox type="success" message={feedback} />
      <AlertBox type="error" message={error} />

      {selectedEvent ? (
        renderEventProgram(selectedEvent)
      ) : (
        <>
          <SectionHeader
            title="Colloquium Events"
            subtitle="Select an event to view the venue, panelists, and presentation schedule."
          />

          {isAdmin ? (
            <Button
              title="New Colloquium Event"
              icon="add-circle-outline"
              onPress={openCreateModal}
            />
          ) : null}

          <InputField
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search event, venue, study, or presenter..."
          />

          <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
            {["all", "ongoing", "upcoming", "completed"].map((st) => {
              const active = statusFilter === st;
              return (
                <TouchableOpacity
                  key={st}
                  onPress={() => setStatusFilter(st)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.maroon : colors.surfaceMuted,
                      borderColor: active ? colors.maroon : colors.borderStrong,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: active ? "#FFF" : colors.text,
                      fontWeight: "700",
                      fontSize: 12,
                      textTransform: "capitalize",
                    }}
                  >
                    {st}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {loading ? (
            <Card>
              <Text style={{ color: colors.textMuted }}>Loading colloquium events...</Text>
            </Card>
          ) : filteredEvents.length === 0 ? (
            <EmptyBox
              title="No Colloquium Events"
              description="Upcoming CICS Research Congress schedules will appear here."
            />
          ) : (
            <>
              {paginatedEvents.map((ev) => {
                const { month, day } = getColloquiumDateParts(ev.eventDate);
                const entryCount = (ev.entries || []).length;
                const panelCount = (ev.reviewers || []).length;
                const attendeeCount = (ev.attendees || []).filter((a) => a && a.user).length;
                const isGoing = (ev.attendees || []).some(
                  (a) => String(a?.user?._id || a?.user) === currentUserId
                );

                return (
                  <Card key={ev._id} style={{ padding: 0, overflow: "hidden", gap: 0 }}>
                    <ImageBackground
                      source={SIDEBAR_BG}
                      resizeMode="cover"
                      style={{ backgroundColor: "#1B3044" }}
                    >
                      <View
                        style={{
                          backgroundColor: "rgba(21, 39, 58, 0.88)",
                          padding: 14,
                          flexDirection: "row",
                          gap: 12,
                          alignItems: "center",
                        }}
                      >
                        <View style={styles.dateBoxSm}>
                          <Text style={{ fontSize: 9.5, fontWeight: "700", color: "#B4D1E6" }}>
                            {month}
                          </Text>
                          <Text style={{ fontSize: 18, fontWeight: "700", color: "#FFFFFF" }}>
                            {day}
                          </Text>
                        </View>

                        <View style={{ flex: 1, gap: 4 }}>
                          <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                            <Badge
                              label={String(ev.status || "upcoming").toUpperCase()}
                              variant={
                                ev.status === "ongoing"
                                  ? "success"
                                  : ev.status === "completed"
                                  ? "gold"
                                  : "maroon"
                              }
                            />
                            {isGoing ? <Badge label="ATTENDING" variant="success" /> : null}
                            {ev.academicYear ? (
                              <Text style={{ fontSize: 11, fontWeight: "600", color: "#CFE3F2" }}>
                                AY {ev.academicYear}
                              </Text>
                            ) : null}
                          </View>
                          <Text style={{ fontWeight: "700", fontSize: 16, color: "#FFFFFF" }}>
                            {ev.title}
                          </Text>
                        </View>
                      </View>
                    </ImageBackground>

                    <View style={{ padding: 14, gap: 10 }}>
                      {ev.theme ? (
                        <Text style={{ fontSize: 12.5, fontStyle: "italic", color: colors.textMuted }}>
                          "{ev.theme}"
                        </Text>
                      ) : null}

                      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
                        <View style={{ flex: 1, minWidth: 130 }}>
                          <Text style={{ fontSize: 10, fontWeight: "700", color: colors.textMuted }}>
                            DATE &amp; TIME
                          </Text>
                          <Text style={{ fontSize: 12.5, fontWeight: "600", color: colors.text }}>
                            {formatDate(ev.eventDate)}
                          </Text>
                          <Text style={{ fontSize: 11.5, color: colors.textMuted }}>
                            {ev.eventTime || "Time TBA"}
                          </Text>
                        </View>
                        <View style={{ flex: 1, minWidth: 130 }}>
                          <Text style={{ fontSize: 10, fontWeight: "700", color: colors.textMuted }}>
                            VENUE &amp; FORMAT
                          </Text>
                          <Text style={{ fontSize: 12.5, fontWeight: "600", color: colors.text }}>
                            {ev.venue || "To be announced"}
                          </Text>
                          <Text style={{ fontSize: 11.5, color: colors.textMuted }}>
                            {getModalityText(ev.modality)}
                          </Text>
                        </View>
                      </View>

                      <View
                        style={{
                          flexDirection: "row",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 8,
                          paddingTop: 6,
                          borderTopWidth: 1,
                          borderColor: colors.border,
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: "700", color: colors.maroon, flex: 1 }}>
                          {entryCount} {entryCount === 1 ? "Presentation" : "Presentations"} ·{" "}
                          {panelCount} {panelCount === 1 ? "Panelist" : "Panelists"} ·{" "}
                          {attendeeCount} Attending
                        </Text>

                        <View style={{ flexDirection: "row", gap: 6, alignItems: "center" }}>
                          {isAdmin ? (
                            <>
                              <TouchableOpacity
                                onPress={() => openEditModal(ev)}
                                style={[
                                  styles.iconSquareBtn,
                                  { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                                ]}
                              >
                                <Ionicons name="create-outline" size={16} color={colors.text} />
                              </TouchableOpacity>
                              <TouchableOpacity
                                onPress={() => confirmDeleteEvent(ev)}
                                style={[
                                  styles.iconSquareBtn,
                                  { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                                ]}
                              >
                                <Ionicons name="trash-outline" size={16} color={colors.danger} />
                              </TouchableOpacity>
                            </>
                          ) : null}
                          <Button
                            title="View Schedule"
                            small
                            onPress={() => setSelectedEventId(ev._id)}
                          />
                        </View>
                      </View>
                    </View>
                  </Card>
                );
              })}

              <PaginationBar
                page={evPage}
                totalPages={evTotalPages}
                totalItems={evTotalItems}
                pageSize={evPageSize}
                onPageChange={setEvPage}
                itemLabel="events"
              />
            </>
          )}
        </>
      )}

      <Modal visible={eventModalOpen} animationType="slide">
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
          <ScrollView contentContainerStyle={{ padding: 18, gap: 10 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ fontSize: 19, fontWeight: "700", color: colors.text }}>
                {editingId ? "Edit Colloquium Event" : "New Colloquium Event"}
              </Text>
              <Button
                title="Close"
                variant="secondary"
                small
                onPress={() => setEventModalOpen(false)}
              />
            </View>

            <InputField
              label="Event Title"
              value={evTitle}
              onChangeText={setEvTitle}
              placeholder="CICS Research Congress 2026"
            />
            <InputField
              label="Theme"
              value={evTheme}
              onChangeText={setEvTheme}
              placeholder="Innovating Computing Solutions"
            />
            <InputField
              label="Event Date (YYYY-MM-DD)"
              value={evDate}
              onChangeText={setEvDate}
              placeholder="2026-05-15"
            />
            <InputField
              label="Event Time (Start – End)"
              value={evTime}
              onChangeText={setEvTime}
              placeholder="e.g. 8:00 AM – 5:00 PM"
            />

            <View style={{ gap: 6 }}>
              <Text style={{ fontSize: 13, fontWeight: "600", color: colors.text }}>
                Event Modality
              </Text>
              <View style={{ flexDirection: "row", gap: 6 }}>
                {[
                  { key: "onsite", label: "On-Site" },
                  { key: "online", label: "Online" },
                  { key: "hybrid", label: "Hybrid" },
                ].map((mod) => (
                  <TouchableOpacity
                    key={mod.key}
                    onPress={() => setEvModality(mod.key)}
                    style={[
                      styles.chip,
                      {
                        flex: 1,
                        alignItems: "center",
                        backgroundColor:
                          evModality === mod.key ? colors.maroon : colors.surfaceMuted,
                        borderColor:
                          evModality === mod.key ? colors.maroon : colors.borderStrong,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: evModality === mod.key ? "#FFF" : colors.text,
                        fontWeight: "700",
                        fontSize: 12,
                      }}
                    >
                      {mod.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <InputField
              label="Venue / Room"
              value={evVenue}
              onChangeText={setEvVenue}
              placeholder="CICS Audio-Visual Room"
            />
            {evModality !== "onsite" ? (
              <InputField
                label="Online Meeting Link"
                value={evMeetingLink}
                onChangeText={setEvMeetingLink}
                placeholder="https://meet.google.com/..."
              />
            ) : null}
            <InputField
              label="Who Should Attend"
              value={evAudience}
              onChangeText={setEvAudience}
              placeholder="CICS Faculty & Students (BSIT / BSIS)"
            />
            <InputField
              label="Attendee Guidelines / Reminders"
              value={evGuidelines}
              onChangeText={setEvGuidelines}
              placeholder="Arrive 15 minutes early; college uniform required."
            />
            <InputField
              label="Academic Year"
              value={evAy}
              onChangeText={setEvAy}
              placeholder="2025-2026"
            />

            <View style={{ gap: 6 }}>
              <Text style={{ fontSize: 13, fontWeight: "600", color: colors.text }}>
                Status
              </Text>
              <View style={{ flexDirection: "row", gap: 6 }}>
                {["upcoming", "ongoing", "completed"].map((st) => (
                  <TouchableOpacity
                    key={st}
                    onPress={() => setEvStatus(st)}
                    style={[
                      styles.chip,
                      {
                        flex: 1,
                        alignItems: "center",
                        backgroundColor:
                          evStatus === st ? colors.maroon : colors.surfaceMuted,
                        borderColor:
                          evStatus === st ? colors.maroon : colors.borderStrong,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: evStatus === st ? "#FFF" : colors.text,
                        fontWeight: "700",
                        fontSize: 12,
                        textTransform: "capitalize",
                      }}
                    >
                      {st}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {facultyList.length > 0 ? (
              <View style={{ gap: 6 }}>
                <Text style={{ fontSize: 13, fontWeight: "600", color: colors.text }}>
                  Assign Faculty Panelists
                </Text>
                <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
                  {facultyList.map((fac) => {
                    const selected = evReviewers.includes(fac._id);
                    return (
                      <TouchableOpacity
                        key={fac._id}
                        onPress={() =>
                          setEvReviewers((prev) =>
                            selected
                              ? prev.filter((id) => id !== fac._id)
                              : [...prev, fac._id]
                          )
                        }
                        style={[
                          styles.chip,
                          {
                            backgroundColor: selected ? colors.maroon : colors.surfaceMuted,
                            borderColor: selected ? colors.maroon : colors.borderStrong,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            color: selected ? "#FFF" : colors.text,
                            fontSize: 12,
                            fontWeight: "600",
                          }}
                        >
                          {fac.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {paperOptions.length > 0 ? (
              <View style={{ gap: 6 }}>
                <Text style={{ fontSize: 13, fontWeight: "600", color: colors.text }}>
                  Add Research Study Entry
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 6 }}
                >
                  {paperOptions.slice(0, 12).map((p) => {
                    const active = selectedPaperId === p._id;
                    return (
                      <TouchableOpacity
                        key={p._id}
                        onPress={() => setSelectedPaperId(p._id)}
                        style={[
                          styles.chip,
                          {
                            maxWidth: 220,
                            backgroundColor: active ? colors.maroon : colors.surfaceMuted,
                            borderColor: active ? colors.maroon : colors.borderStrong,
                          },
                        ]}
                      >
                        <Text
                          numberOfLines={1}
                          style={{
                            color: active ? "#FFF" : colors.text,
                            fontSize: 12,
                            fontWeight: "600",
                          }}
                        >
                          {p.title}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
                <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                  <View style={{ flex: 1 }}>
                    <InputField
                      value={scheduleSlot}
                      onChangeText={setScheduleSlot}
                      placeholder="Slot (e.g. 9:00 AM)"
                    />
                  </View>
                  <Button
                    title="Add Study"
                    variant="secondary"
                    small
                    onPress={() => {
                      if (!selectedPaperId || evEntries.some((x) => x.paper === selectedPaperId)) {
                        return;
                      }
                      const found = paperOptions.find((p) => p._id === selectedPaperId);
                      setEvEntries((prev) => [
                        ...prev,
                        {
                          paper: selectedPaperId,
                          paperTitle: found?.title || "Study",
                          presenterName: found?.author || "",
                          scheduleSlot: scheduleSlot.trim(),
                        },
                      ]);
                      setSelectedPaperId("");
                      setScheduleSlot("");
                    }}
                  />
                </View>

                {evEntries.map((en, idx) => (
                  <View
                    key={`${en.paper}-${idx}`}
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: 8,
                      borderRadius: 8,
                      backgroundColor: colors.surfaceMuted,
                    }}
                  >
                    <Text numberOfLines={1} style={{ flex: 1, fontSize: 12, color: colors.text }}>
                      {en.paperTitle}
                      {en.scheduleSlot ? ` (${en.scheduleSlot})` : ""}
                    </Text>
                    <TouchableOpacity
                      onPress={() =>
                        setEvEntries((prev) => prev.filter((_, i) => i !== idx))
                      }
                    >
                      <Text style={{ fontSize: 12, fontWeight: "700", color: colors.danger }}>
                        Remove
                      </Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            ) : null}

            <Button
              title={editingId ? "Save Changes" : "Create Event"}
              onPress={handleSaveEvent}
              loading={savingEv}
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <Modal visible={Boolean(evalTarget)} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <Card style={{ width: "92%", maxWidth: 420, gap: 10 }}>
            <Text style={{ fontSize: 17, fontWeight: "700", color: colors.text }}>
              Evaluate Presentation
            </Text>
            <Text style={{ fontSize: 13, fontWeight: "600", color: colors.textMuted }}>
              {evalTarget?.entry?.paper?.title || "Research Paper"}
            </Text>
            <View style={{ flexDirection: "row", gap: 6 }}>
              {["95", "90", "85", "80"].map((preset) => (
                <TouchableOpacity
                  key={preset}
                  onPress={() => setScore(preset)}
                  style={[
                    styles.chip,
                    {
                      flex: 1,
                      alignItems: "center",
                      backgroundColor:
                        score === preset ? colors.maroon : colors.surfaceMuted,
                      borderColor:
                        score === preset ? colors.maroon : colors.borderStrong,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: score === preset ? "#FFF" : colors.text,
                      fontWeight: "700",
                      fontSize: 12,
                    }}
                  >
                    {preset}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <InputField
              label="Score (0–100)"
              value={score}
              onChangeText={setScore}
              keyboardType="number-pad"
            />
            <View style={{ flexDirection: "row", gap: 6 }}>
              {["approve", "revise", "decline"].map((rec) => (
                <TouchableOpacity
                  key={rec}
                  onPress={() => setRecommendation(rec)}
                  style={[
                    styles.chip,
                    {
                      flex: 1,
                      alignItems: "center",
                      backgroundColor:
                        recommendation === rec ? colors.maroon : colors.surfaceMuted,
                      borderColor:
                        recommendation === rec ? colors.maroon : colors.borderStrong,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: recommendation === rec ? "#FFF" : colors.text,
                      fontWeight: "700",
                      fontSize: 12,
                      textTransform: "capitalize",
                    }}
                  >
                    {rec}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <InputField
              label="Comments"
              value={comments}
              onChangeText={setComments}
              multiline
              numberOfLines={3}
            />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button
                title="Cancel"
                variant="secondary"
                small
                onPress={() => setEvalTarget(null)}
                style={{ flex: 1 }}
              />
              <Button
                title="Save Score"
                small
                onPress={submitEvaluation}
                loading={savingEval}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  dateBox: {
    width: 52,
    minHeight: 56,
    borderRadius: 11,
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1,
    borderColor: "rgba(142,174,193,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  dateBoxSm: {
    width: 48,
    minHeight: 52,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1,
    borderColor: "rgba(142,174,193,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  bannerEditBtn: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  bannerDeleteBtn: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "rgba(180,43,56,0.75)",
  },
  iconSquareBtn: {
    padding: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
});
