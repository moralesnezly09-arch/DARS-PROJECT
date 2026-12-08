import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as DocumentPicker from "expo-document-picker";
import { Ionicons } from "@expo/vector-icons";
import api, { getAssetUrl } from "../api";
import { openExternalAsset } from "../utils/mobileHelpers";
import { CICS_PROGRAMS } from "../theme";
import { useApp } from "../context/AuthContext";
import {
  AlertBox,
  Badge,
  Button,
  Card,
  EmptyBox,
  InputField,
  KeywordTagsInput,
  MonthActivityChart,
  PageScroll,
  PaginationBar,
  ProgressBarRow,
  SectionHeader,
  UserAvatar,
  usePagination,
} from "../components/UI";

const SIDEBAR_BG = require("../../assets/sidebar-bg.png");
const CICS_LOGO = require("../../assets/logo.jpg");

function StatTile({ label, value, note, icon, fullWidth = false }) {
  const { colors } = useApp();
  if (fullWidth) {
    return (
      <Card
        style={{
          width: "100%",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          borderTopWidth: 3,
          borderTopColor: colors.maroon,
        }}
      >
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text style={{ fontSize: 10.5, fontWeight: "700", color: colors.textMuted, letterSpacing: 0.6 }}>
            {label}
          </Text>
          {note ? (
            <Text style={{ fontSize: 11.5, color: colors.textMuted }}>{note}</Text>
          ) : null}
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Text style={{ fontSize: 25, fontWeight: "700", color: colors.maroon }}>
            {Number(value || 0).toLocaleString()}
          </Text>
          {icon ? (
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 9,
                backgroundColor: colors.maroonSoft,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name={icon} size={16} color={colors.maroon} />
            </View>
          ) : null}
        </View>
      </Card>
    );
  }
  return (
    <Card
      style={{
        width: "48%",
        flexGrow: 1,
        gap: 6,
        borderTopWidth: 3,
        borderTopColor: colors.maroon,
      }}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ fontSize: 10, fontWeight: "700", color: colors.textMuted, letterSpacing: 0.6 }}>
          {label}
        </Text>
        {icon ? (
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              backgroundColor: colors.maroonSoft,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name={icon} size={15} color={colors.maroon} />
          </View>
        ) : null}
      </View>
      <Text style={{ fontSize: 25, fontWeight: "700", color: colors.maroon }}>
        {Number(value || 0).toLocaleString()}
      </Text>
      {note ? (
        <Text style={{ fontSize: 11.5, color: colors.textMuted }}>{note}</Text>
      ) : null}
    </Card>
  );
}

export function AdminDashboardScreen({ onNavigate }) {
  const { user, colors } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAllYears, setShowAllYears] = useState(false);

  const loadSummary = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await api.get("/analytics/summary");
      setData(res.data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  const firstName = user?.name?.trim()?.split(" ")[0] || "Admin";
  const byCourse = Array.isArray(data?.byCourse) ? data.byCourse : [];
  const byYear = Array.isArray(data?.byYear)
    ? [...data.byYear].sort((a, b) => Number(b.year || 0) - Number(a.year || 0))
    : [];
  const visibleYears = showAllYears ? byYear : byYear.slice(0, 5);
  const monthly = Array.isArray(data?.monthly) ? data.monthly : [];
  const recentPapers = Array.isArray(data?.recentPapers) ? data.recentPapers : [];
  const recentStudents = Array.isArray(data?.recentStudents) ? data.recentStudents : [];

  const maxCourse = Math.max(...byCourse.map((c) => Number(c.count || 0)), 1);
  const maxYear = Math.max(...byYear.map((y) => Number(y.count || 0)), 1);

  return (
    <PageScroll
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => loadSummary(true)} />
      }
    >
      <ImageBackground
        source={SIDEBAR_BG}
        resizeMode="cover"
        style={styles.heroWrap}
        imageStyle={{ borderRadius: 16 }}
      >
        <View style={styles.heroOverlay}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
              <Image source={CICS_LOGO} style={styles.heroLogo} />
              <View style={{ flex: 1 }}>
                <Text style={styles.heroEyebrow}>CICS ADMINISTRATION</Text>
                <Text style={styles.heroTitle} numberOfLines={1}>
                  Welcome back, {firstName}
                </Text>
              </View>
            </View>
            <View style={styles.heroAdminPill}>
              <Text style={styles.heroAdminText}>ADMIN</Text>
            </View>
          </View>
          <Text style={styles.heroSub}>
            Overview of CICS BSIT & BSIS research papers, pending reviews, and faculty congress activity.
          </Text>
        </View>
      </ImageBackground>

      {loading ? (
        <Card>
          <Text style={{ color: colors.textMuted }}>Loading dashboard...</Text>
        </Card>
      ) : (
        <>
          <View style={styles.statGrid}>
            <StatTile
              label="TOTAL PAPERS"
              value={data?.totalPapers}
              note="Approved BSIT & BSIS"
              icon="document-text-outline"
            />
            <StatTile
              label="TOTAL STUDENTS"
              value={data?.totalStudents}
              note="Registered accounts"
              icon="people-outline"
            />
            <StatTile
              label="NEW THIS MONTH"
              value={data?.newStudentsThisMonth}
              note="Current month signups"
              icon="person-add-outline"
              fullWidth
            />
          </View>

          <View style={styles.adminActionGrid}>
            {[
              { key: "admin-papers", title: "Manage Papers", sub: "Upload & archive", icon: "document-text-outline" },
              { key: "faculty-reviews", title: "Review Queue", sub: "Approve studies", icon: "shield-checkmark-outline" },
              { key: "colloquium", title: "Colloquium", sub: "Research congress", icon: "ribbon-outline" },
              { key: "admin-faculty", title: "Faculty", sub: "Manage reviewers", icon: "people-circle-outline" },
              { key: "admin-analytics", title: "Analytics", sub: "Archive insights", icon: "bar-chart-outline" },
              { key: "admin-audit", title: "Audit Trail", sub: "Security log", icon: "lock-closed-outline" },
            ].map((item) => (
              <TouchableOpacity
                key={item.key}
                onPress={() => onNavigate(item.key)}
                style={[
                  styles.adminActionCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={[styles.adminActionIcon, { backgroundColor: colors.maroonSoft }]}>
                  <Ionicons name={item.icon} size={18} color={colors.maroon} />
                </View>
                <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: "700", color: colors.text }} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={{ fontSize: 11, color: colors.textMuted }} numberOfLines={1}>
                    {item.sub}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          <Card style={{ gap: 10 }}>
            <SectionHeader title="Monthly Activity" />
            <MonthActivityChart items={monthly} />
          </Card>

          <Card style={{ gap: 10 }}>
            <SectionHeader title="Papers per Program" />
            {byCourse.length === 0 ? (
              <Text style={{ color: colors.textMuted }}>No data yet.</Text>
            ) : (
              byCourse.map((item) => (
                <ProgressBarRow
                  key={item.course}
                  label={item.course}
                  count={Number(item.count || 0)}
                  maxCount={maxCourse}
                  accent="maroon"
                />
              ))
            )}
          </Card>

          <Card style={{ gap: 10 }}>
            <SectionHeader
              title="Papers per Year"
              subtitle={
                byYear.length > 5 && !showAllYears
                  ? `Showing latest 5 of ${byYear.length} years`
                  : undefined
              }
              actionLabel={
                byYear.length > 5
                  ? showAllYears
                    ? "Latest 5"
                    : `Show all (${byYear.length})`
                  : undefined
              }
              onAction={
                byYear.length > 5
                  ? () => setShowAllYears((prev) => !prev)
                  : undefined
              }
            />
            {byYear.length === 0 ? (
              <Text style={{ color: colors.textMuted }}>No data yet.</Text>
            ) : (
              visibleYears.map((item) => (
                <ProgressBarRow
                  key={item.year}
                  label={String(item.year)}
                  count={Number(item.count || 0)}
                  maxCount={maxYear}
                  accent="gold"
                />
              ))
            )}
          </Card>

          <Card style={{ gap: 8 }}>
            <SectionHeader
              title="Recent Uploaded Papers"
              actionLabel="Manage →"
              onAction={() => onNavigate("admin-papers")}
            />
            {recentPapers.length === 0 ? (
              <Text style={{ color: colors.textMuted }}>No papers yet.</Text>
            ) : (
              recentPapers.map((p) => (
                <View key={p.id} style={[styles.rowItem, { borderTopColor: colors.border }]}>
                  <Text style={{ fontWeight: "600", color: colors.text }}>{p.title}</Text>
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>
                    {p.author} · {p.course} · {p.year}
                  </Text>
                </View>
              ))
            )}
          </Card>

          <Card style={{ gap: 8 }}>
            <SectionHeader
              title="Recent Student Registrations"
              actionLabel="View all →"
              onAction={() => onNavigate("admin-students")}
            />
            {recentStudents.length === 0 ? (
              <Text style={{ color: colors.textMuted }}>No students yet.</Text>
            ) : (
              recentStudents.map((s) => (
                <View
                  key={s.id}
                  style={[
                    styles.rowItem,
                    {
                      borderTopColor: colors.border,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 10,
                    },
                  ]}
                >
                  <UserAvatar
                    name={s.name}
                    profilePicture={s.profilePicture}
                    size={36}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: "600", color: colors.text }}>{s.name}</Text>
                    <Text style={{ fontSize: 12, color: colors.textMuted }}>
                      {s.program || "Unspecified"} {s.year ? `· ${s.year}` : ""}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </Card>
        </>
      )}
    </PageScroll>
  );
}

export function AdminPapersScreen() {
  const { colors } = useApp();
  const [papers, setPapers] = useState([]);
  const [search, setSearch] = useState("");
  const [programFilter, setProgramFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [year, setYear] = useState("");
  const [course, setCourse] = useState("BSIT");
  const [semester, setSemester] = useState("1st Semester");
  const [adviser, setAdviser] = useState("");
  const [keywords, setKeywords] = useState("");
  const [abstract, setAbstract] = useState("");
  const [pickedFile, setPickedFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState("");

  const loadPapers = async () => {
    try {
      setLoading(true);
      const res = await api.get("/papers/admin/all");
      setPapers(Array.isArray(res.data) ? res.data : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPapers();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setTitle("");
    setAuthor("");
    setYear("");
    setCourse("BSIT");
    setSemester("1st Semester");
    setAdviser("");
    setKeywords("");
    setAbstract("");
    setPickedFile(null);
    setFormErr("");
    setModalVisible(true);
  };

  const openEdit = (paper) => {
    setEditingId(paper._id);
    setTitle(paper.title || "");
    setAuthor(paper.author || "");
    setYear(String(paper.year || ""));
    setCourse(paper.course || "BSIT");
    setSemester(paper.semester || "1st Semester");
    setAdviser(paper.adviser || "");
    setKeywords(Array.isArray(paper.keywords) ? paper.keywords.join(", ") : "");
    setAbstract(paper.abstract || "");
    setPickedFile(null);
    setFormErr("");
    setModalVisible(true);
  };

  const pickPdf = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: "application/pdf",
      copyToCacheDirectory: true,
    });
    if (!result.canceled && result.assets?.[0]) {
      setPickedFile(result.assets[0]);
    }
  };

  const savePaper = async () => {
    if (!title.trim() || !author.trim() || !year.trim() || !abstract.trim()) {
      setFormErr("Title, author, year, and abstract are required.");
      return;
    }
    if (!editingId && !pickedFile) {
      setFormErr("Please select a PDF file.");
      return;
    }

    try {
      setSaving(true);
      setFormErr("");
      const data = new FormData();
      data.append("title", title.trim());
      data.append("author", author.trim());
      data.append("year", year.trim());
      data.append("course", course);
      data.append("semester", semester);
      data.append("adviser", adviser.trim());
      data.append("keywords", keywords);
      data.append("abstract", abstract.trim());

      if (pickedFile) {
        if (Platform.OS === "web" && pickedFile.file) {
          data.append("file", pickedFile.file);
        } else {
          data.append("file", {
            uri: pickedFile.uri,
            name: pickedFile.name || `paper-${Date.now()}.pdf`,
            type: pickedFile.mimeType || "application/pdf",
          });
        }
      }

      if (editingId) {
        await api.put(`/papers/${editingId}`, data, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      } else {
        await api.post("/papers", data, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      setModalVisible(false);
      await loadPapers();
    } catch (err) {
      setFormErr(err.response?.data?.message || "Failed to save paper.");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (paper) => {
    const nextStatus = paper.status === "archived" ? "approved" : "archived";
    await api.patch(`/papers/${paper._id}/status`, { status: nextStatus });
    await loadPapers();
  };

  const confirmDeletePaper = (paper) => {
    const runDelete = async () => {
      await api.delete(`/papers/${paper._id}`);
      setPapers((prev) => prev.filter((p) => p._id !== paper._id));
    };

    if (Platform.OS === "web") {
      if (window.confirm(`Delete "${paper.title}"? This cannot be undone.`)) {
        runDelete();
      }
      return;
    }

    Alert.alert("Delete Paper", `Remove "${paper.title}" from the archive?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: runDelete },
    ]);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return papers.filter((p) => {
      const matchSearch =
        !q ||
        (p.title || "").toLowerCase().includes(q) ||
        (p.author || "").toLowerCase().includes(q);
      const matchProgram =
        !programFilter ||
        String(p.course || "").toUpperCase() === programFilter;
      const matchStatus =
        !statusFilter || (p.status || "approved") === statusFilter;
      return matchSearch && matchProgram && matchStatus;
    });
  }, [papers, search, programFilter, statusFilter]);

  const {
    page,
    setPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems: paginatedPapers,
  } = usePagination(filtered, 8, `${search}|${programFilter}|${statusFilter}`);

  return (
    <PageScroll>
      <Button
        title="Upload Research Paper"
        icon="add-circle-outline"
        onPress={openCreate}
      />

      <Card style={{ gap: 10, padding: 12 }}>
        <InputField
          value={search}
          onChangeText={setSearch}
          placeholder="Search title or author..."
          leftIcon="search-outline"
        />

        <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
          {["", "BSIT", "BSIS"].map((prog) => (
            <TouchableOpacity
              key={prog || "ALL_PROG"}
              onPress={() => setProgramFilter(prog)}
              style={[
                styles.filterChip,
                {
                  backgroundColor:
                    programFilter === prog ? colors.maroon : colors.surfaceMuted,
                  borderColor:
                    programFilter === prog ? colors.maroon : colors.borderStrong,
                },
              ]}
            >
              <Text
                style={{
                  color: programFilter === prog ? "#FFF" : colors.text,
                  fontSize: 12,
                  fontWeight: "600",
                }}
              >
                {prog || "All Programs"}
              </Text>
            </TouchableOpacity>
          ))}

          {[
            { key: "", label: "All Status" },
            { key: "approved", label: "Active" },
            { key: "archived", label: "Archived" },
          ].map((st) => (
            <TouchableOpacity
              key={st.key || "ALL_ST"}
              onPress={() => setStatusFilter(st.key)}
              style={[
                styles.filterChip,
                {
                  backgroundColor:
                    statusFilter === st.key ? colors.gold : colors.surfaceMuted,
                  borderColor:
                    statusFilter === st.key ? colors.gold : colors.borderStrong,
                },
              ]}
            >
              <Text
                style={{
                  color: statusFilter === st.key ? "#13202B" : colors.text,
                  fontSize: 12,
                  fontWeight: "600",
                }}
              >
                {st.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </Card>

      {loading ? (
        <Card>
          <Text style={{ color: colors.textMuted }}>Loading papers...</Text>
        </Card>
      ) : filtered.length === 0 ? (
        <EmptyBox
          title="No papers found"
          description="Upload a research paper or clear your filters."
        />
      ) : (
        <>
          {paginatedPapers.map((paper) => {
            const isArchived = paper.status === "archived";
            const pdfUrl = getAssetUrl(paper.filePath);
            return (
              <Card key={paper._id} style={{ gap: 8 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 6 }}>
                  <View style={{ flexDirection: "row", gap: 6 }}>
                    <Badge label={paper.course} variant="maroon" />
                    <Badge label={String(paper.year)} />
                  </View>
                  <Badge
                    label={isArchived ? "Archived" : "Active"}
                    variant={isArchived ? "gold" : "success"}
                  />
                </View>

                <Text style={{ fontWeight: "700", fontSize: 15, color: colors.text }}>
                  {paper.title}
                </Text>
                <Text style={{ fontSize: 13, color: colors.textMuted }}>
                  {paper.author}
                </Text>

                <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", paddingTop: 4 }}>
                  {pdfUrl ? (
                    <Button
                      title="PDF"
                      variant="secondary"
                      small
                      onPress={() => openExternalAsset(pdfUrl)}
                    />
                  ) : null}
                  <Button title="Edit" variant="secondary" small onPress={() => openEdit(paper)} />
                  <Button
                    title={isArchived ? "Restore" : "Archive"}
                    variant="secondary"
                    small
                    onPress={() => toggleStatus(paper)}
                  />
                  <Button
                    title="Delete"
                    variant="danger"
                    small
                    onPress={() => confirmDeletePaper(paper)}
                  />
                </View>
              </Card>
            );
          })}

          <PaginationBar
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={setPage}
            itemLabel="papers"
          />
        </>
      )}

      <Modal visible={modalVisible} animationType="slide">
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <ScrollView
              contentContainerStyle={{ padding: 18, gap: 12 }}
              keyboardShouldPersistTaps="handled"
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ fontSize: 20, fontWeight: "700", color: colors.text }}>
                  {editingId ? "Edit Paper" : "Upload Paper"}
                </Text>
                <Button
                  title="Close"
                  variant="secondary"
                  small
                  onPress={() => setModalVisible(false)}
                />
              </View>

              <AlertBox type="error" message={formErr} />

              <InputField label="Title" value={title} onChangeText={setTitle} />
              <InputField label="Author(s)" value={author} onChangeText={setAuthor} />
              <InputField
                label="Year"
                value={year}
                onChangeText={setYear}
                keyboardType="number-pad"
              />

              <View style={{ flexDirection: "row", gap: 8 }}>
                {CICS_PROGRAMS.map((p) => (
                  <TouchableOpacity
                    key={p.value}
                    onPress={() => setCourse(p.value)}
                    style={[
                      styles.programBtn,
                      {
                        backgroundColor:
                          course === p.value ? colors.maroon : colors.surface,
                        borderColor:
                          course === p.value ? colors.maroon : colors.borderStrong,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: course === p.value ? "#FFF" : colors.text,
                        fontWeight: "700",
                      }}
                    >
                      {p.value}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <InputField label="Adviser" value={adviser} onChangeText={setAdviser} />
              <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
                {["1st Semester", "2nd Semester", "Summer"].map((sem) => (
                  <TouchableOpacity
                    key={sem}
                    onPress={() => setSemester(sem)}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor:
                          semester === sem ? colors.maroon : colors.surfaceMuted,
                        borderColor:
                          semester === sem ? colors.maroon : colors.borderStrong,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: semester === sem ? "#FFF" : colors.text,
                        fontSize: 12,
                        fontWeight: "600",
                      }}
                    >
                      {sem}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <KeywordTagsInput
                label="Keywords"
                value={keywords}
                onChangeText={setKeywords}
                placeholder="Type a keyword and tap Add"
              />
              <InputField
                label="Abstract"
                value={abstract}
                onChangeText={setAbstract}
                multiline
                numberOfLines={4}
              />

              <Button
                title={pickedFile ? `PDF: ${pickedFile.name}` : "Choose PDF Document"}
                variant="secondary"
                icon="document-attach-outline"
                onPress={pickPdf}
              />

              <Button
                title={editingId ? "Save Changes" : "Upload Paper"}
                onPress={savePaper}
                loading={saving}
              />
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </PageScroll>
  );
}

export function AdminStudentsScreen({ onOpenChat }) {
  const { colors } = useApp();
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [programFilter, setProgramFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [promoteRank, setPromoteRank] = useState("Instructor I");
  const [promoteContact, setPromoteContact] = useState("");
  const [promoting, setPromoting] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [roleError, setRoleError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/users/students")
      .then((res) => setStudents(Array.isArray(res.data) ? res.data : []))
      .catch(() => setStudents([]))
      .finally(() => setLoading(false));
  }, []);

  const years = useMemo(
    () => [...new Set(students.map((s) => s.year).filter(Boolean))],
    [students]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const matchSearch =
        !q ||
        (s.name || "").toLowerCase().includes(q) ||
        (s.email || "").toLowerCase().includes(q) ||
        (s.studentId || "").toLowerCase().includes(q);
      const matchProg =
        !programFilter ||
        String(s.program || "").toUpperCase() === programFilter;
      const matchYear = !yearFilter || String(s.year || "") === yearFilter;
      return matchSearch && matchProg && matchYear;
    });
  }, [students, search, programFilter, yearFilter]);

  const {
    page,
    setPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems: paginatedStudents,
  } = usePagination(filtered, 10, `${search}|${programFilter}|${yearFilter}`);

  return (
    <PageScroll>
      <AlertBox type="success" message={feedback} />
      <Card style={{ gap: 10, padding: 12 }}>
        <InputField
          value={search}
          onChangeText={setSearch}
          placeholder="Search name, email, or Student ID..."
          leftIcon="search-outline"
        />

        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          {["", "BSIT", "BSIS"].map((prog) => (
            <TouchableOpacity
              key={prog || "ALL"}
              onPress={() => setProgramFilter(prog)}
              style={[
                styles.filterChip,
                {
                  backgroundColor:
                    programFilter === prog ? colors.maroon : colors.surfaceMuted,
                  borderColor:
                    programFilter === prog ? colors.maroon : colors.borderStrong,
                },
              ]}
            >
              <Text
                style={{
                  color: programFilter === prog ? "#FFF" : colors.text,
                  fontSize: 12,
                  fontWeight: "600",
                }}
              >
                {prog || "All Programs"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {years.length > 0 ? (
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
            <TouchableOpacity
              onPress={() => setYearFilter("")}
              style={[
                styles.filterChip,
                {
                  backgroundColor:
                    yearFilter === "" ? colors.maroon : colors.surfaceMuted,
                  borderColor:
                    yearFilter === "" ? colors.maroon : colors.borderStrong,
                },
              ]}
            >
              <Text
                style={{
                  color: yearFilter === "" ? "#FFF" : colors.text,
                  fontSize: 12,
                  fontWeight: "600",
                }}
              >
                All Years
              </Text>
            </TouchableOpacity>
            {years.map((yr) => (
              <TouchableOpacity
                key={yr}
                onPress={() => setYearFilter(yr)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor:
                      yearFilter === yr ? colors.maroon : colors.surfaceMuted,
                    borderColor:
                      yearFilter === yr ? colors.maroon : colors.borderStrong,
                  },
                ]}
              >
                <Text
                  style={{
                    color: yearFilter === yr ? "#FFF" : colors.text,
                    fontSize: 12,
                    fontWeight: "600",
                  }}
                >
                  {yr}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}
      </Card>

      <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: "700" }}>
        Showing {filtered.length} of {students.length} student(s)
      </Text>

      {loading ? (
        <Card>
          <Text style={{ color: colors.textMuted }}>Loading students...</Text>
        </Card>
      ) : filtered.length === 0 ? (
        <EmptyBox title="No students found" description="Try another search or filter." />
      ) : (
        <>
          {paginatedStudents.map((student) => (
            <Card key={student._id} style={{ gap: 8 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <UserAvatar
                  name={student.name}
                  profilePicture={student.profilePicture}
                  size={44}
                />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: "700", fontSize: 15, color: colors.text }}>
                    {student.name}
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>
                    ID: {student.studentId || "—"} · {student.email}
                  </Text>
                </View>
                <Badge label={student.program || "—"} variant="maroon" />
              </View>

              <View style={{ flexDirection: "row", gap: 8 }}>
                <Button
                  title="View Info"
                  variant="secondary"
                  small
                  onPress={() => {
                    setSelectedStudent(student);
                    setPromoteRank("Instructor I");
                    setPromoteContact("");
                    setRoleError("");
                  }}
                  style={{ flex: 1 }}
                />
                <Button
                  title="Message"
                  small
                  onPress={() => onOpenChat({ studentId: student._id, student })}
                  style={{ flex: 1 }}
                />
              </View>
            </Card>
          ))}

          <PaginationBar
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={setPage}
            itemLabel="students"
          />
        </>
      )}

      <Modal
        visible={Boolean(selectedStudent)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedStudent(null)}
      >
        <View style={styles.modalOverlay}>
          <Card style={{ width: "92%", maxWidth: 420, gap: 12 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ fontSize: 18, fontWeight: "700", color: colors.text }}>
                Student Details
              </Text>
              <TouchableOpacity onPress={() => setSelectedStudent(null)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            {selectedStudent ? (
              <>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                  <UserAvatar
                    name={selectedStudent.name}
                    profilePicture={selectedStudent.profilePicture}
                    size={54}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: "700", fontSize: 16, color: colors.text }}>
                      {selectedStudent.name}
                    </Text>
                    <Text style={{ fontSize: 13, color: colors.textMuted }}>
                      {selectedStudent.email}
                    </Text>
                  </View>
                </View>
                <View style={{ gap: 4 }}>
                  <Text style={{ color: colors.text }}>
                    Student ID: {selectedStudent.studentId || "—"}
                  </Text>
                  <Text style={{ color: colors.text }}>
                    Program: {selectedStudent.program || "—"}
                  </Text>
                  <Text style={{ color: colors.text }}>
                    Year Level: {selectedStudent.year || "—"}
                  </Text>
                  <Text style={{ color: colors.text }}>
                    Saved Bookmarks: {selectedStudent.bookmarkCount ?? 0}
                  </Text>
                </View>
                <View style={{ gap: 8, paddingTop: 10, borderTopWidth: 1, borderColor: colors.border }}>
                  <Text style={{ fontWeight: "700", fontSize: 13, color: colors.text }}>
                    Change Role to Faculty Staff
                  </Text>
                  <AlertBox type="error" message={roleError} />
                  <InputField
                    label="Academic Rank"
                    value={promoteRank}
                    onChangeText={setPromoteRank}
                    placeholder="Instructor I"
                  />
                  <InputField
                    label="Contact Number (optional)"
                    value={promoteContact}
                    onChangeText={setPromoteContact}
                    placeholder="09XXXXXXXXX"
                    keyboardType="phone-pad"
                  />
                  <Button
                    title="Promote to Faculty Staff"
                    variant="secondary"
                    loading={promoting}
                    onPress={async () => {
                      try {
                        setPromoting(true);
                        setRoleError("");
                        const res = await api.patch(`/users/${selectedStudent._id}/role`, {
                          role: "faculty",
                          academicRank: promoteRank.trim(),
                          contactNumber: promoteContact.trim(),
                          isAuthorizedReviewer: true,
                        });
                        setStudents((prev) =>
                          prev.filter((s) => s._id !== selectedStudent._id)
                        );
                        setFeedback(
                          res.data?.message ||
                            `${selectedStudent.name} is now registered as Faculty Staff.`
                        );
                        setSelectedStudent(null);
                      } catch (e) {
                        setRoleError(
                          e.response?.data?.message || "Unable to change role."
                        );
                      } finally {
                        setPromoting(false);
                      }
                    }}
                  />
                </View>

                <Button
                  title="Open Support Chat"
                  onPress={() => {
                    const s = selectedStudent;
                    setSelectedStudent(null);
                    onOpenChat({ studentId: s._id, student: s });
                  }}
                />
              </>
            ) : null}
          </Card>
        </View>
      </Modal>
    </PageScroll>
  );
}

export function AdminAnalyticsScreen() {
  const { colors } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [yearFilter, setYearFilter] = useState("");
  const [semesterFilter, setSemesterFilter] = useState("");
  const [programFilter, setProgramFilter] = useState("");
  const [showAllYears, setShowAllYears] = useState(false);

  const loadSummary = (filters = {}) => {
    setLoading(true);
    api
      .get("/analytics/summary", {
        params: {
          year: filters.year?.trim() || undefined,
          semester: filters.semester || undefined,
          program: filters.program || undefined,
        },
      })
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSummary({ year: "", semester: "", program: "" });
  }, []);

  if (loading) {
    return (
      <PageScroll>
        <Card>
          <Text style={{ color: colors.textMuted }}>Loading analytics...</Text>
        </Card>
      </PageScroll>
    );
  }

  const byCourse = Array.isArray(data?.byCourse) ? data.byCourse : [];
  const byYear = Array.isArray(data?.byYear)
    ? [...data.byYear].sort((a, b) => Number(b.year || 0) - Number(a.year || 0))
    : [];
  const visibleYears = showAllYears ? byYear : byYear.slice(0, 5);
  const bySemester = Array.isArray(data?.bySemester) ? data.bySemester : [];
  const mostBookmarked = Array.isArray(data?.mostBookmarked) ? data.mostBookmarked : [];
  const monthly = Array.isArray(data?.monthly) ? data.monthly : [];

  const maxCourse = Math.max(...byCourse.map((c) => Number(c.count || 0)), 1);
  const maxYear = Math.max(...byYear.map((y) => Number(y.count || 0)), 1);
  const maxSemester = Math.max(...bySemester.map((s) => Number(s.count || 0)), 1);

  return (
    <PageScroll>
      <Card style={{ gap: 8, padding: 12 }}>
        <InputField
          label="Report Year Filter"
          value={yearFilter}
          onChangeText={setYearFilter}
          placeholder="All years (e.g. 2025)"
          keyboardType="number-pad"
        />
        <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
          {["", "BSIT", "BSIS"].map((prog) => (
            <TouchableOpacity
              key={prog || "ALL_P"}
              onPress={() => {
                setProgramFilter(prog);
                loadSummary({ year: yearFilter, semester: semesterFilter, program: prog });
              }}
              style={[
                styles.filterChip,
                {
                  backgroundColor:
                    programFilter === prog ? colors.maroon : colors.surfaceMuted,
                  borderColor:
                    programFilter === prog ? colors.maroon : colors.borderStrong,
                },
              ]}
            >
              <Text style={{ color: programFilter === prog ? "#FFF" : colors.text, fontSize: 12, fontWeight: "600" }}>
                {prog || "All Programs"}
              </Text>
            </TouchableOpacity>
          ))}
          {["", "1st Semester", "2nd Semester", "Summer"].map((sem) => (
            <TouchableOpacity
              key={sem || "ALL_S"}
              onPress={() => {
                setSemesterFilter(sem);
                loadSummary({ year: yearFilter, semester: sem, program: programFilter });
              }}
              style={[
                styles.filterChip,
                {
                  backgroundColor:
                    semesterFilter === sem ? colors.gold : colors.surfaceMuted,
                  borderColor:
                    semesterFilter === sem ? colors.gold : colors.borderStrong,
                },
              ]}
            >
              <Text style={{ color: semesterFilter === sem ? "#13202B" : colors.text, fontSize: 12, fontWeight: "600" }}>
                {sem || "All Semesters"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <Button
          title="Apply Year Filter"
          small
          variant="secondary"
          onPress={() =>
            loadSummary({ year: yearFilter, semester: semesterFilter, program: programFilter })
          }
        />
      </Card>

      <View style={styles.statGrid}>
        <StatTile label="TOTAL PAPERS" value={data?.totalPapers} />
        <StatTile label="PENDING REVIEWS" value={data?.pendingPapersCount} />
        <StatTile label="TOTAL STUDENTS" value={data?.totalStudents} />
        <StatTile label="FACULTY" value={data?.facultyCount} />
      </View>

      <Card style={{ gap: 10 }}>
        <SectionHeader title="Monthly Activity" />
        <MonthActivityChart items={monthly} />
      </Card>

      <Card style={{ gap: 10 }}>
        <SectionHeader title="Papers per Semester" />
        {bySemester.map((item) => (
          <ProgressBarRow
            key={item.semester}
            label={item.semester}
            count={Number(item.count || 0)}
            maxCount={maxSemester}
            accent="gold"
          />
        ))}
      </Card>

      <Card style={{ gap: 10 }}>
        <SectionHeader title="Papers per Program" />
        {byCourse.map((item) => (
          <ProgressBarRow
            key={item.course}
            label={item.course}
            count={Number(item.count || 0)}
            maxCount={maxCourse}
            accent="maroon"
          />
        ))}
      </Card>

      <Card style={{ gap: 10 }}>
        <SectionHeader
          title="Papers per Year"
          subtitle={
            byYear.length > 5 && !showAllYears
              ? `Showing latest 5 of ${byYear.length} years`
              : undefined
          }
          actionLabel={
            byYear.length > 5
              ? showAllYears
                ? "Latest 5"
                : `Show all (${byYear.length})`
              : undefined
          }
          onAction={
            byYear.length > 5
              ? () => setShowAllYears((prev) => !prev)
              : undefined
          }
        />
        {visibleYears.map((item) => (
          <ProgressBarRow
            key={item.year}
            label={String(item.year)}
            count={Number(item.count || 0)}
            maxCount={maxYear}
            accent="gold"
          />
        ))}
      </Card>

      <Card style={{ gap: 8 }}>
        <SectionHeader title="Most Bookmarked Papers" />
        {mostBookmarked.length === 0 ? (
          <Text style={{ color: colors.textMuted }}>No bookmarks recorded yet.</Text>
        ) : (
          mostBookmarked.map((paper, idx) => (
            <View
              key={paper.id || idx}
              style={[styles.rowItem, { borderTopColor: colors.border }]}
            >
              <Text style={{ fontWeight: "600", color: colors.text }}>
                {idx + 1}. {paper.title}
              </Text>
              <Text style={{ fontSize: 12, color: colors.textMuted }}>
                {paper.author} · {paper.count} saved
              </Text>
            </View>
          ))
        )}
      </Card>
    </PageScroll>
  );
}

export function AdminAuditLogsScreen() {
  const { colors } = useApp();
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
    limit: 12,
    totalPages: 1,
  });
  const [category, setCategory] = useState("");
  const [severity, setSeverity] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadLogs = async (
    nextPage = 1,
    isRefresh = false,
    filters = { category, severity, search }
  ) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await api.get("/audit-logs", {
        params: {
          page: nextPage,
          limit: 12,
          category: filters.category || undefined,
          severity: filters.severity || undefined,
          search: filters.search?.trim() || undefined,
        },
      });
      setLogs(Array.isArray(res.data?.logs) ? res.data.logs : []);
      if (res.data?.summary) setSummary(res.data.summary);
      if (res.data?.pagination) setPagination(res.data.pagination);
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadLogs(1, false, { category: "", severity: "", search: "" });
  }, []);

  const formatTs = (val) => {
    if (!val) return "—";
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const formatAction = (val) =>
    String(val || "EVENT")
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <PageScroll
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadLogs(pagination.page, true)}
        />
      }
    >
      <View style={styles.statGrid}>
        <StatTile label="TOTAL EVENTS" value={summary.totalLogs} icon="shield-checkmark-outline" />
        <StatTile label="CRITICAL" value={summary.criticalCount} icon="warning-outline" />
        <StatTile label="SECURITY" value={summary.securityCount} icon="lock-closed-outline" />
        <StatTile label="LAST 24 HOURS" value={summary.last24hCount} icon="time-outline" />
      </View>

      <Card style={{ gap: 10, padding: 12 }}>
        <InputField
          label="Search Audit Log"
          value={search}
          onChangeText={setSearch}
          placeholder="Actor, paper title, action, or IP..."
        />

        <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
          {[
            { id: "", label: "All" },
            { id: "paper", label: "Papers" },
            { id: "user", label: "Users" },
            { id: "security", label: "Security" },
            { id: "settings", label: "Settings" },
            { id: "colloquium", label: "Colloquium" },
          ].map((cat) => (
            <TouchableOpacity
              key={cat.id || "ALL_CAT"}
              onPress={() => {
                setCategory(cat.id);
                loadLogs(1, false, { category: cat.id, severity, search });
              }}
              style={[
                styles.filterChip,
                {
                  backgroundColor:
                    category === cat.id ? colors.maroon : colors.surfaceMuted,
                  borderColor:
                    category === cat.id ? colors.maroon : colors.borderStrong,
                },
              ]}
            >
              <Text
                style={{
                  color: category === cat.id ? "#FFF" : colors.text,
                  fontSize: 12,
                  fontWeight: "600",
                }}
              >
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
          {[
            { id: "", label: "All Severities" },
            { id: "critical", label: "Critical" },
            { id: "warning", label: "Warning" },
            { id: "info", label: "Info" },
          ].map((sev) => (
            <TouchableOpacity
              key={sev.id || "ALL_SEV"}
              onPress={() => {
                setSeverity(sev.id);
                loadLogs(1, false, { category, severity: sev.id, search });
              }}
              style={[
                styles.filterChip,
                {
                  backgroundColor:
                    severity === sev.id ? colors.gold : colors.surfaceMuted,
                  borderColor:
                    severity === sev.id ? colors.gold : colors.borderStrong,
                },
              ]}
            >
              <Text
                style={{
                  color: severity === sev.id ? "#13202B" : colors.text,
                  fontSize: 12,
                  fontWeight: "600",
                }}
              >
                {sev.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Button
          title="Search Log"
          small
          variant="secondary"
          onPress={() => loadLogs(1, false, { category, severity, search })}
        />
      </Card>

      {loading ? (
        <Card>
          <Text style={{ color: colors.textMuted }}>Loading audit trail...</Text>
        </Card>
      ) : logs.length === 0 ? (
        <EmptyBox
          title="No audit events found"
          description="Try clearing filters or perform an action to verify logging."
        />
      ) : (
        <View style={{ gap: 10 }}>
          {logs.map((log) => (
            <Card key={log._id} style={{ gap: 6 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <Badge
                  label={String(log.severity || "info").toUpperCase()}
                  variant={
                    log.severity === "critical"
                      ? "danger"
                      : log.severity === "warning"
                      ? "gold"
                      : "neutral"
                  }
                />
                <Text style={{ fontSize: 11.5, color: colors.textMuted }}>
                  {formatTs(log.createdAt)}
                </Text>
              </View>

              <Text style={{ fontWeight: "700", fontSize: 14.5, color: colors.text }}>
                {formatAction(log.action)}
              </Text>
              <Text style={{ fontSize: 12.5, color: colors.textMuted }}>
                By {log.actorName} ({log.actorRole}) · {log.category}
              </Text>
              {log.targetLabel ? (
                <Text style={{ fontSize: 13, fontWeight: "600", color: colors.maroon }}>
                  {log.targetLabel}
                </Text>
              ) : null}
              {log.details ? (
                <Text style={{ fontSize: 12.5, color: colors.text, lineHeight: 18 }}>
                  {log.details}
                </Text>
              ) : null}
              {log.ipAddress ? (
                <Text style={{ fontSize: 11, color: colors.textMuted }}>
                  IP: {log.ipAddress}
                </Text>
              ) : null}
            </Card>
          ))}

          <PaginationBar
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.total}
            pageSize={pagination.limit}
            onPageChange={(nextPage) => loadLogs(nextPage)}
          />
        </View>
      )}
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  heroWrap: {
    borderRadius: 16,
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowColor: "#142434",
        shadowOpacity: 0.18,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 5 },
      },
      android: {
        elevation: 4,
      },
      default: {
        boxShadow: "0 10px 24px rgba(20, 36, 52, 0.15)",
      },
    }),
  },
  heroOverlay: {
    backgroundColor: "rgba(22, 43, 66, 0.85)",
    padding: 18,
    gap: 8,
  },
  heroLogo: {
    width: 42,
    height: 42,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#8EAEC1",
    backgroundColor: "#FFFFFF",
  },
  heroEyebrow: {
    color: "#B4D1E6",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
  },
  heroTitle: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "700",
    fontFamily: Platform.select({ ios: "Georgia", android: "serif", default: "Georgia" }),
  },
  heroSub: {
    color: "rgba(235, 243, 250, 0.88)",
    fontSize: 13,
    lineHeight: 18,
  },
  heroAdminPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    borderWidth: 1,
    borderColor: "rgba(142, 174, 193, 0.55)",
  },
  heroAdminText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  statGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  adminActionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  adminActionCard: {
    width: "48%",
    flexGrow: 1,
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    ...Platform.select({
      ios: {
        shadowColor: "#1F3142",
        shadowOpacity: 0.08,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
      },
      android: {
        elevation: 2,
      },
      default: {
        boxShadow: "0 4px 12px rgba(31, 49, 66, 0.07)",
      },
    }),
  },
  adminActionIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  rowItem: {
    paddingTop: 8,
    borderTopWidth: 1,
    gap: 2,
  },
  programBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  avatarSm: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
});
