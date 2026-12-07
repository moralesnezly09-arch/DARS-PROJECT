import React, { useEffect, useMemo, useState } from "react";
import {
  Image,
  ImageBackground,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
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
  PageScroll,
  PaginationBar,
  PaperCardSkeleton,
  PaperListItem,
  SectionHeader,
  ToastBanner,
  usePagination,
} from "../components/UI";

const SIDEBAR_BG = require("../../assets/sidebar-bg.png");
const CICS_LOGO = require("../../assets/logo.jpg");

const PROGRAM_DESCRIPTIONS = {
  BSIT: "Capstone and applied research in software systems, networking, cybersecurity, and mobile/web computing.",
  BSIS: "Information systems analysis, enterprise workflows, data governance, and business process technologies.",
};

export function StudentHomeScreen({ onOpenPaper, onGoToPapers, onOpenRoute }) {
  const { user, colors } = useApp();
  const [search, setSearch] = useState("");
  const [recentPapers, setRecentPapers] = useState([]);
  const [totalPapersCount, setTotalPapersCount] = useState(0);
  const [nextColloquium, setNextColloquium] = useState(null);
  const [programTab, setProgramTab] = useState("ALL");
  const [toast, setToast] = useState(null);
  const [recommendedPapers, setRecommendedPapers] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [searchHistory, setSearchHistory] = useState([]);
  const [bookmarkCount, setBookmarkCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const showToastMsg = (message, type = "info") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 2600);
  };

  const loadData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [papersRes, viewedRes, historyRes, bookmarksRes, recRes, colRes] =
        await Promise.allSettled([
          api.get("/papers", { params: { sort: "newest" } }),
          api.get("/papers/recently-viewed"),
          api.get("/users/search-history"),
          api.get("/bookmarks"),
          user?.program
            ? api.get("/papers", {
                params: { course: user.program, sort: "newest" },
              })
            : Promise.resolve({ data: [] }),
          api.get("/colloquium"),
        ]);

      if (papersRes.status === "fulfilled") {
        const list = papersRes.value.data || [];
        setTotalPapersCount(list.length);
        setRecentPapers(list);
      }
      if (viewedRes.status === "fulfilled") {
        setRecentlyViewed((viewedRes.value.data || []).slice(0, 4));
      }
      if (historyRes.status === "fulfilled") {
        setSearchHistory(historyRes.value.data || []);
      }
      if (bookmarksRes.status === "fulfilled") {
        setBookmarkCount((bookmarksRes.value.data || []).length);
      }
      if (recRes.status === "fulfilled") {
        setRecommendedPapers((recRes.value.data || []).slice(0, 3));
      }
      if (colRes.status === "fulfilled") {
        const cList = Array.isArray(colRes.value.data) ? colRes.value.data : [];
        const active =
          cList.find((c) => c.status === "ongoing") ||
          cList.find((c) => c.status === "upcoming") ||
          null;
        setNextColloquium(active);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.program]);

  const toggleBookmark = async (paperId) => {
    try {
      const res = await api.post(`/bookmarks/${paperId}`);
      const nextFlag = Boolean(res.data.isBookmarked);
      const updater = (items) =>
        items.map((p) =>
          p._id === paperId ? { ...p, isBookmarked: nextFlag } : p
        );
      setRecentPapers(updater);
      setRecommendedPapers(updater);
      setBookmarkCount((c) => Math.max(0, c + (nextFlag ? 1 : -1)));
      showToastMsg(
        nextFlag ? "Saved to Bookmarks" : "Removed from Bookmarks",
        nextFlag ? "success" : "info"
      );
    } catch {
      showToastMsg("Could not update bookmark.", "error");
    }
  };

  const visibleRecentPapers = (
    programTab === "ALL"
      ? recentPapers
      : recentPapers.filter(
          (p) => String(p.course || "").toUpperCase() === programTab
        )
  ).slice(0, 4);

  const clearHistory = async () => {
    try {
      await api.delete("/users/search-history");
      setSearchHistory([]);
    } catch {
      // ignore
    }
  };

  const firstName = user?.name?.trim()?.split(" ")[0] || "Student";

  return (
    <PageScroll
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} />
      }
    >
      {/* Architectural CICS Welcome Hero */}
      <ImageBackground
        source={SIDEBAR_BG}
        resizeMode="cover"
        style={styles.heroWrap}
        imageStyle={{ borderRadius: 16 }}
      >
        <View style={styles.heroOverlay}>
          <View style={styles.heroTop}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
              <Image source={CICS_LOGO} style={styles.heroLogo} />
              <View style={{ flex: 1 }}>
                <Text style={styles.heroEyebrow}>CICS RESEARCH ARCHIVE</Text>
                <Text style={styles.heroTitle} numberOfLines={1}>
                  Welcome, {firstName}
                </Text>
              </View>
            </View>
            {user?.program ? (
              <View style={styles.heroProgPill}>
                <Text style={styles.heroProgText}>{user.program}</Text>
              </View>
            ) : null}
          </View>

          <Text style={styles.heroSubtitle}>
            Discover approved BSIT and BSIS thesis and capstone studies, or submit your research.
          </Text>

          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <TouchableOpacity
              onPress={() => onGoToPapers({})}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: "rgba(255,255,255,0.14)",
                borderWidth: 1,
                borderColor: "rgba(255,255,255,0.25)",
              }}
            >
              <Text style={{ fontSize: 11.5, fontWeight: "700", color: "#FFFFFF" }}>
                {totalPapersCount} Approved Studies
              </Text>
            </TouchableOpacity>
            {nextColloquium ? (
              <TouchableOpacity
                onPress={() => onOpenRoute("colloquium")}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 999,
                  backgroundColor: "rgba(200, 150, 46, 0.28)",
                  borderWidth: 1,
                  borderColor: "rgba(224, 179, 84, 0.7)",
                }}
              >
                <Text style={{ fontSize: 11.5, fontWeight: "700", color: "#FEF3C7" }}>
                  Colloquium · {new Date(nextColloquium.eventDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <View style={styles.heroSearchRow}>
            <View style={styles.heroInputWrap}>
              <Ionicons name="search-outline" size={17} color="#5A6B7C" />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search title, author, or keyword..."
                placeholderTextColor="#6A7C8E"
                onSubmitEditing={() => onGoToPapers({ search })}
                style={styles.heroInput}
              />
            </View>
            <TouchableOpacity
              onPress={() => onGoToPapers({ search })}
              style={[styles.heroSearchBtn, { backgroundColor: colors.maroon }]}
              accessibilityLabel="Search research papers"
            >
              <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </ImageBackground>

      {/* Primary 2x2 Action Tiles */}
      <View style={styles.quickRow}>
        <TouchableOpacity
          onPress={() => onGoToPapers({})}
          style={[
            styles.quickCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={[styles.quickIcon, { backgroundColor: colors.maroonSoft }]}>
            <Ionicons name="library-outline" size={20} color={colors.maroon} />
          </View>
          <Text style={[styles.quickTitle, { color: colors.text }]}>
            Browse Archive
          </Text>
          <Text style={{ fontSize: 11.5, color: colors.textMuted }}>
            Search BSIT & BSIS
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => onOpenRoute("submit-paper")}
          style={[
            styles.quickCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={[styles.quickIcon, { backgroundColor: colors.maroonSoft }]}>
            <Ionicons name="cloud-upload-outline" size={20} color={colors.maroon} />
          </View>
          <Text style={[styles.quickTitle, { color: colors.text }]}>
            Submit Study
          </Text>
          <Text style={{ fontSize: 11.5, color: colors.textMuted }}>
            Proposal or Final
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.quickRow}>
        <TouchableOpacity
          onPress={() => onOpenRoute("bookmarks")}
          style={[
            styles.quickCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={[styles.quickIcon, { backgroundColor: colors.goldSoft }]}>
            <Ionicons name="bookmark-outline" size={20} color={colors.warning} />
          </View>
          <Text style={[styles.quickTitle, { color: colors.text }]}>
            Saved Papers
          </Text>
          <Text style={{ fontSize: 11.5, color: colors.textMuted }}>
            {bookmarkCount} bookmarked
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => onOpenRoute("colloquium")}
          style={[
            styles.quickCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={[styles.quickIcon, { backgroundColor: colors.goldSoft }]}>
            <Ionicons name="ribbon-outline" size={20} color={colors.warning} />
          </View>
          <Text style={[styles.quickTitle, { color: colors.text }]}>
            Colloquium
          </Text>
          <Text style={{ fontSize: 11.5, color: colors.textMuted }}>
            Research Congress
          </Text>
        </TouchableOpacity>
      </View>

      {/* Horizontal Program & Quick Shortcuts Strip */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
      >
        {[
          { label: "BSIT Studies", icon: "laptop-outline", action: () => onGoToPapers({ course: "BSIT" }) },
          { label: "BSIS Studies", icon: "analytics-outline", action: () => onGoToPapers({ course: "BSIS" }) },
          { label: "My Submissions", icon: "folder-open-outline", action: () => onOpenRoute("my-submissions") },
          { label: "Programs", icon: "grid-outline", action: () => onOpenRoute("categories") },
          { label: "Recent Views", icon: "time-outline", action: () => onOpenRoute("activity") },
        ].map((item) => (
          <TouchableOpacity
            key={item.label}
            onPress={item.action}
            style={[
              styles.shortcutPill,
              { backgroundColor: colors.surface, borderColor: colors.borderStrong },
            ]}
          >
            <Ionicons name={item.icon} size={15} color={colors.maroon} />
            <Text style={{ fontSize: 12.5, fontWeight: "700", color: colors.text }}>
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Search History */}
      {searchHistory.length > 0 ? (
        <Card style={{ gap: 10 }}>
          <View style={styles.rowBetween}>
            <Text style={{ fontWeight: "700", fontSize: 14, color: colors.text }}>
              Recent Searches
            </Text>
            <TouchableOpacity onPress={clearHistory}>
              <Text style={{ fontSize: 12, fontWeight: "600", color: colors.maroon }}>
                Clear
              </Text>
            </TouchableOpacity>
          </View>
          <View style={styles.chipRow}>
            {searchHistory.slice(0, 6).map((term) => (
              <TouchableOpacity
                key={term}
                onPress={() => onGoToPapers({ search: term })}
                style={[
                  styles.chip,
                  {
                    borderColor: colors.borderStrong,
                    backgroundColor: colors.surfaceMuted,
                  },
                ]}
              >
                <Ionicons name="search-outline" size={13} color={colors.textMuted} />
                <Text style={{ fontSize: 12, color: colors.text }}>{term}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>
      ) : null}

      <ToastBanner
        message={toast?.message}
        type={toast?.type}
        onHide={() => setToast(null)}
      />

      {/* Recently Uploaded */}
      <SectionHeader
        eyebrow="Latest Additions"
        title="Recently Uploaded Papers"
        actionLabel="View all →"
        onAction={() => onGoToPapers({})}
      />

      <View style={{ flexDirection: "row", gap: 6 }}>
        {["ALL", "BSIT", "BSIS"].map((tab) => {
          const active = programTab === tab;
          return (
            <TouchableOpacity
              key={tab}
              onPress={() => setProgramTab(tab)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.maroon : colors.surface,
                  borderColor: active ? colors.maroon : colors.borderStrong,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  color: active ? "#FFFFFF" : colors.text,
                }}
              >
                {tab === "ALL" ? "All Programs" : tab}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading ? (
        <PaperCardSkeleton count={3} />
      ) : visibleRecentPapers.length === 0 ? (
        <EmptyBox
          title="No research papers yet"
          description={`Approved ${programTab === "ALL" ? "BSIT and BSIS" : programTab} studies will appear here.`}
        />
      ) : (
        visibleRecentPapers.map((paper) => (
          <PaperListItem
            key={paper._id}
            paper={paper}
            onOpen={onOpenPaper}
            onToggleBookmark={toggleBookmark}
            onPressKeyword={(kw) => onGoToPapers({ search: kw })}
          />
        ))
      )}

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 ? (
        <Card style={{ gap: 10 }}>
          <SectionHeader
            title="Recently Viewed"
            actionLabel="Full history →"
            onAction={() => onOpenRoute("activity")}
          />
          {recentlyViewed.map((paper) => (
            <TouchableOpacity
              key={`rv-${paper._id}`}
              onPress={() => onOpenPaper(paper)}
              style={[styles.listRow, { borderTopColor: colors.border }]}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontWeight: "600", color: colors.text }} numberOfLines={2}>
                  {paper.title}
                </Text>
                <Text style={{ fontSize: 12, color: colors.textMuted }}>
                  {paper.author} · {paper.course} · {paper.year}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </TouchableOpacity>
          ))}
        </Card>
      ) : null}
    </PageScroll>
  );
}

export function ResearchPapersScreen({ initialFilters = {}, onOpenPaper }) {
  const { colors } = useApp();
  const [search, setSearch] = useState(initialFilters.search || "");
  const [course, setCourse] = useState(initialFilters.course || "");
  const [year, setYear] = useState("");
  const [semester, setSemester] = useState("");
  const [sort, setSort] = useState("newest");
  const [showFilters, setShowFilters] = useState(false);
  const [compactView, setCompactView] = useState(false);
  const [toast, setToast] = useState(null);
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setSearch(initialFilters.search || "");
    setCourse(initialFilters.course || "");
    fetchPapers({
      search: initialFilters.search || "",
      course: initialFilters.course || "",
      year: "",
      semester: "",
      sort: "newest",
    });
  }, [initialFilters.search, initialFilters.course]);

  const fetchPapers = async (override) => {
    const active = override || { search, course, year, semester, sort };
    try {
      setLoading(true);
      setError("");
      const res = await api.get("/papers", {
        params: {
          search: active.search?.trim() || undefined,
          course: active.course || undefined,
          year: active.year?.trim() || undefined,
          semester: active.semester || undefined,
          sort: active.sort || "newest",
        },
      });
      setPapers(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load papers.");
    } finally {
      setLoading(false);
    }
  };

  const toggleBookmark = async (paperId) => {
    try {
      const res = await api.post(`/bookmarks/${paperId}`);
      const nextFlag = Boolean(res.data.isBookmarked);
      setPapers((prev) =>
        prev.map((p) =>
          p._id === paperId
            ? { ...p, isBookmarked: nextFlag }
            : p
        )
      );
      setToast({
        message: nextFlag ? "Saved to Bookmarks" : "Removed from Bookmarks",
        type: nextFlag ? "success" : "info",
      });
      setTimeout(() => setToast(null), 2400);
    } catch {
      setToast({ message: "Could not update bookmark.", type: "error" });
      setTimeout(() => setToast(null), 2400);
    }
  };

  const clearAll = () => {
    setSearch("");
    setCourse("");
    setYear("");
    setSemester("");
    setSort("newest");
    setShowFilters(false);
    fetchPapers({ search: "", course: "", year: "", semester: "", sort: "newest" });
  };

  const activeFilterCount = [
    course !== "",
    year !== "",
    semester !== "",
    sort !== "newest",
  ].filter(Boolean).length;

  const {
    page,
    setPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems: paginatedPapers,
  } = usePagination(papers, 8, `${search}|${course}|${year}|${semester}|${sort}`);

  return (
    <PageScroll>
      {/* Compact Search Bar */}
      <Card style={{ gap: 10, padding: 12 }}>
        <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
          <View style={{ flex: 1 }}>
            <InputField
              value={search}
              onChangeText={setSearch}
              placeholder="Title, author, or keyword..."
              leftIcon="search-outline"
              onSubmitEditing={() => fetchPapers({ search, course, year, sort })}
            />
          </View>
          <TouchableOpacity
            onPress={() => fetchPapers({ search, course, year, sort })}
            style={[styles.squareBtn, { backgroundColor: colors.maroon }]}
            accessibilityLabel="Search"
          >
            <Ionicons name="search" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <View style={styles.rowBetween}>
          <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap", flex: 1 }}>
            {["", "BSIT", "BSIS"].map((prog) => {
              const active = course === prog;
              return (
                <TouchableOpacity
                  key={prog || "ALL"}
                  onPress={() => {
                    setCourse(prog);
                    fetchPapers({ search, course: prog, year, sort });
                  }}
                  style={[
                    styles.filterPill,
                    {
                      backgroundColor: active ? colors.maroon : colors.surfaceMuted,
                      borderColor: active ? colors.maroon : colors.borderStrong,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: active ? "#FFFFFF" : colors.text,
                      fontWeight: "600",
                      fontSize: 12,
                    }}
                  >
                    {prog || "All"}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            onPress={() => setShowFilters((prev) => !prev)}
            style={[
              styles.filterPill,
              {
                flexDirection: "row",
                alignItems: "center",
                gap: 5,
                backgroundColor: showFilters ? colors.maroonSoft : colors.surfaceMuted,
                borderColor: showFilters ? colors.maroon : colors.borderStrong,
              },
            ]}
          >
            <Ionicons name="options-outline" size={14} color={colors.maroon} />
            <Text style={{ fontSize: 12, fontWeight: "700", color: colors.maroon }}>
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
            </Text>
          </TouchableOpacity>
        </View>

        {showFilters ? (
          <View
            style={{
              paddingTop: 10,
              borderTopWidth: 1,
              borderTopColor: colors.border,
              gap: 10,
            }}
          >
            <InputField
              label="Publication Year"
              value={year}
              onChangeText={setYear}
              placeholder="e.g. 2025"
              keyboardType="number-pad"
            />

            <View style={{ gap: 6 }}>
              <Text style={{ fontSize: 13, fontWeight: "600", color: colors.text }}>
                Semester
              </Text>
              <View style={styles.chipRow}>
                {["", "1st Semester", "2nd Semester", "Summer"].map((sem) => {
                  const active = semester === sem;
                  return (
                    <TouchableOpacity
                      key={sem || "ALL_SEM"}
                      onPress={() => setSemester(sem)}
                      style={[
                        styles.filterPill,
                        {
                          backgroundColor: active
                            ? colors.maroon
                            : colors.surfaceMuted,
                          borderColor: active
                            ? colors.maroon
                            : colors.borderStrong,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: "600",
                          color: active ? "#FFFFFF" : colors.text,
                        }}
                      >
                        {sem || "All Terms"}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View style={{ gap: 6 }}>
              <Text style={{ fontSize: 13, fontWeight: "600", color: colors.text }}>
                Sort Order
              </Text>
              <View style={styles.chipRow}>
                {[
                  { key: "newest", label: "Newest" },
                  { key: "oldest", label: "Oldest" },
                  { key: "title-asc", label: "Title A–Z" },
                  { key: "title-desc", label: "Title Z–A" },
                ].map((opt) => {
                  const active = sort === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      onPress={() => setSort(opt.key)}
                      style={[
                        styles.filterPill,
                        {
                          backgroundColor: active
                            ? colors.maroon
                            : colors.surfaceMuted,
                          borderColor: active
                            ? colors.maroon
                            : colors.borderStrong,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: "600",
                          color: active ? "#FFFFFF" : colors.text,
                        }}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button
                title="Apply"
                onPress={() => {
                  setShowFilters(false);
                  fetchPapers({ search, course, year, semester, sort });
                }}
                small
                style={{ flex: 1 }}
              />
              <Button
                title="Clear All"
                variant="secondary"
                onPress={clearAll}
                small
                style={{ flex: 1 }}
              />
            </View>
          </View>
        ) : null}
      </Card>

      <ToastBanner
        message={toast?.message}
        type={toast?.type}
        onHide={() => setToast(null)}
      />

      <AlertBox type="error" message={error} />

      <View style={styles.rowBetween}>
        <Text style={{ color: colors.textMuted, fontSize: 13, fontWeight: "600" }}>
          {loading ? "Searching archive..." : `${papers.length} paper(s) found`}
        </Text>
        <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
          <TouchableOpacity
            onPress={() => setCompactView((prev) => !prev)}
            style={[
              styles.filterPill,
              {
                backgroundColor: compactView ? colors.maroonSoft : colors.surface,
                borderColor: compactView ? colors.maroon : colors.borderStrong,
              },
            ]}
          >
            <Text style={{ color: colors.maroon, fontWeight: "700", fontSize: 11.5 }}>
              {compactView ? "Compact ✓" : "Compact"}
            </Text>
          </TouchableOpacity>
          {search || course || year || semester || sort !== "newest" ? (
            <TouchableOpacity onPress={clearAll}>
              <Text style={{ color: colors.maroon, fontWeight: "700", fontSize: 12 }}>
                Reset
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {loading ? (
        <PaperCardSkeleton count={4} />
      ) : papers.length === 0 ? (
        <EmptyBox
          title="No matching papers"
          description="Try another keyword or clear your filters."
          actionLabel="Clear Filters"
          onAction={clearAll}
        />
      ) : (
        <>
          {paginatedPapers.map((paper) => (
            <PaperListItem
              key={paper._id}
              paper={paper}
              compact={compactView}
              onOpen={onOpenPaper}
              onToggleBookmark={toggleBookmark}
              onPressKeyword={(kw) => {
                setSearch(kw);
                fetchPapers({ search: kw, course, year, semester, sort });
              }}
            />
          ))}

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
    </PageScroll>
  );
}

export function PaperDetailScreen({ paperId, onBack, onOpenPaper }) {
  const { colors } = useApp();
  const [paper, setPaper] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError("");
        const res = await api.get(`/papers/${paperId}`);
        setPaper(res.data);
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load paper details.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [paperId]);

  const toggleBookmark = async () => {
    if (!paper) return;
    try {
      const res = await api.post(`/bookmarks/${paper._id}`);
      setPaper((prev) => ({
        ...prev,
        isBookmarked: Boolean(res.data.isBookmarked),
      }));
    } catch {
      // ignore
    }
  };

  const openPdf = () => {
    openExternalAsset(paper?.filePath);
  };

  if (loading) {
    return (
      <View style={styles.centerBox}>
        <Text style={{ color: colors.textMuted }}>Loading paper details...</Text>
      </View>
    );
  }

  if (error || !paper) {
    return (
      <PageScroll>
        <EmptyBox
          title="Paper not found"
          description={error || "This paper could not be loaded."}
          actionLabel="Go Back"
          onAction={onBack}
        />
      </PageScroll>
    );
  }

  const pdfUrl = getAssetUrl(paper.filePath);
  const keywords = Array.isArray(paper.keywords)
    ? paper.keywords.filter(Boolean)
    : [];
  const related = Array.isArray(paper.relatedPapers) ? paper.relatedPapers : [];

  return (
    <PageScroll>
      <TouchableOpacity onPress={onBack} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <Ionicons name="arrow-back" size={17} color={colors.maroon} />
        <Text style={{ color: colors.maroon, fontWeight: "700", fontSize: 14 }}>
          Back
        </Text>
      </TouchableOpacity>

      <Card style={{ borderTopWidth: 4, borderTopColor: colors.maroon, gap: 12 }}>
        <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
          <Badge label={paper.course || "CICS"} variant="maroon" />
          <Badge label={String(paper.year || "")} />
          {paper.semester ? <Badge label={paper.semester} variant="gold" /> : null}
          {paper.submissionType ? (
            <Badge
              label={
                paper.submissionType === "final" ? "Final Defended" : "Proposal"
              }
            />
          ) : null}
        </View>

        <Text style={{ fontSize: 20, fontWeight: "700", color: colors.text, lineHeight: 27 }}>
          {paper.title}
        </Text>

        {/* 2x2 Metadata Grid */}
        <View
          style={[
            styles.metaGrid,
            { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
          ]}
        >
          <View style={styles.metaCell}>
            <Text style={[styles.metaLabel, { color: colors.textMuted }]}>AUTHOR(S)</Text>
            <Text style={[styles.metaVal, { color: colors.text }]}>
              {paper.author || "Not specified"}
            </Text>
          </View>
          <View style={styles.metaCell}>
            <Text style={[styles.metaLabel, { color: colors.textMuted }]}>PROGRAM</Text>
            <Text style={[styles.metaVal, { color: colors.text }]}>
              {paper.course || "Not specified"}
            </Text>
          </View>
          <View style={styles.metaCell}>
            <Text style={[styles.metaLabel, { color: colors.textMuted }]}>YEAR</Text>
            <Text style={[styles.metaVal, { color: colors.text }]}>
              {paper.year || "Not specified"}
            </Text>
          </View>
          <View style={styles.metaCell}>
            <Text style={[styles.metaLabel, { color: colors.textMuted }]}>ADVISER</Text>
            <Text style={[styles.metaVal, { color: colors.text }]}>
              {paper.adviser || "Not specified"}
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: 10 }}>
          <Button
            title={paper.isBookmarked ? "Saved" : "Bookmark"}
            variant={paper.isBookmarked ? "primary" : "secondary"}
            icon={paper.isBookmarked ? "star" : "star-outline"}
            onPress={toggleBookmark}
            style={{ flex: 1 }}
          />
          {pdfUrl ? (
            <Button
              title="Open PDF"
              icon="document-text-outline"
              onPress={openPdf}
              style={{ flex: 1 }}
            />
          ) : null}
        </View>
      </Card>

      {keywords.length > 0 ? (
        <Card style={{ gap: 8 }}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Keywords</Text>
          <View style={styles.chipRow}>
            {keywords.map((k, idx) => (
              <Badge key={`${k}-${idx}`} label={k} variant="maroon" />
            ))}
          </View>
        </Card>
      ) : null}

      <Card style={{ gap: 8 }}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Abstract</Text>
        <Text style={{ fontSize: 14, color: colors.text, lineHeight: 22 }}>
          {paper.abstract || "No abstract available."}
        </Text>
      </Card>

      {Platform.OS === "web" && pdfUrl ? (
        <Card style={{ gap: 8, padding: 10 }}>
          <Text style={[styles.sectionTitle, { color: colors.text, paddingHorizontal: 6 }]}>
            Document Preview
          </Text>
          <iframe
            src={`${pdfUrl}#toolbar=1&navpanes=0`}
            title={`Preview of ${paper.title}`}
            style={{
              width: "100%",
              height: 480,
              border: "none",
              borderRadius: 8,
            }}
          />
        </Card>
      ) : null}

      {related.length > 0 ? (
        <Card style={{ gap: 10 }}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            AI Related Studies
          </Text>
          {related.map((rel) => (
            <TouchableOpacity
              key={rel._id}
              onPress={() => onOpenPaper(rel)}
              style={[styles.listRow, { borderTopColor: colors.border }]}
            >
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ fontWeight: "600", color: colors.text }} numberOfLines={2}>
                  {rel.title}
                </Text>
                <Text style={{ fontSize: 12, color: colors.textMuted }}>
                  {rel.author} {rel.year ? `· ${rel.year}` : ""}
                  {typeof rel.similarityScore === "number"
                    ? ` · ${rel.similarityScore}% match`
                    : ""}
                </Text>
                {Array.isArray(rel.matchedTopics) && rel.matchedTopics.length > 0 ? (
                  <View style={styles.chipRow}>
                    {rel.matchedTopics.map((topic) => (
                      <Badge key={topic} label={topic} variant="maroon" />
                    ))}
                  </View>
                ) : null}
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </TouchableOpacity>
          ))}
        </Card>
      ) : null}
    </PageScroll>
  );
}

export function CategoriesScreen({ onSelectProgram }) {
  const { colors } = useApp();
  const [counts, setCounts] = useState({});
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/papers/categories/list")
      .then((res) => {
        const map = {};
        (res.data || []).forEach((item) => {
          map[String(item.course || "").toUpperCase()] = Number(item.count || 0);
        });
        setCounts(map);
      })
      .catch(() => setCounts({}))
      .finally(() => setLoading(false));
  }, []);

  const filtered = CICS_PROGRAMS.filter((prog) => {
    const q = query.trim().toLowerCase();
    return (
      !q ||
      prog.value.toLowerCase().includes(q) ||
      prog.label.toLowerCase().includes(q)
    );
  });

  return (
    <PageScroll>
      <Card style={{ padding: 12 }}>
        <InputField
          value={query}
          onChangeText={setQuery}
          placeholder="Filter programs (BSIT, BSIS)..."
          leftIcon="search-outline"
        />
      </Card>

      {filtered.map((prog) => (
        <TouchableOpacity
          key={prog.value}
          onPress={() => onSelectProgram(prog.value)}
        >
          <Card style={{ borderLeftWidth: 4, borderLeftColor: colors.maroon, gap: 8 }}>
            <View style={styles.rowBetween}>
              <Text style={{ fontSize: 22, fontWeight: "700", color: colors.maroon }}>
                {prog.value}
              </Text>
              <Badge
                label={loading ? "..." : `${counts[prog.value] || 0} papers`}
                variant="gold"
              />
            </View>
            <Text style={{ fontSize: 14, color: colors.text, fontWeight: "700" }}>
              {prog.label}
            </Text>
            <Text style={{ fontSize: 13, color: colors.textMuted, lineHeight: 19 }}>
              {PROGRAM_DESCRIPTIONS[prog.value] || ""}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
              <Text style={{ color: colors.maroon, fontSize: 13, fontWeight: "700" }}>
                Browse {prog.value} collection
              </Text>
              <Ionicons name="arrow-forward" size={14} color={colors.maroon} />
            </View>
          </Card>
        </TouchableOpacity>
      ))}
    </PageScroll>
  );
}

export function BookmarksScreen({ onOpenPaper, onBrowse }) {
  const { colors } = useApp();
  const [papers, setPapers] = useState([]);
  const [collections, setCollections] = useState([]);
  const [selectedCol, setSelectedCol] = useState("all");
  const [newColName, setNewColName] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const loadBookmarks = async () => {
    try {
      setLoading(true);
      const [bRes, cRes] = await Promise.all([
        api.get("/bookmarks"),
        api.get("/bookmarks/collections"),
      ]);
      setPapers(Array.isArray(bRes.data) ? bRes.data : []);
      setCollections(Array.isArray(cRes.data) ? cRes.data : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookmarks();
  }, []);

  const removeBookmark = async (paperId) => {
    await api.post(`/bookmarks/${paperId}`);
    setPapers((prev) => prev.filter((p) => p._id !== paperId));
  };

  const createCollection = async () => {
    const name = newColName.trim();
    if (!name) return;
    try {
      const res = await api.post("/bookmarks/collections", { name });
      setCollections((prev) => [...prev, res.data.collection]);
      setNewColName("");
    } catch {
      // ignore
    }
  };

  const filtered = useMemo(() => {
    let source = papers;
    if (selectedCol !== "all") {
      const col = collections.find((c) => c._id === selectedCol);
      const ids = new Set((col?.papers || []).map((p) => (p._id || p).toString()));
      source = papers.filter((p) => ids.has(p._id.toString()));
    }
    const q = search.trim().toLowerCase();
    if (!q) return source;
    return source.filter(
      (p) =>
        (p.title || "").toLowerCase().includes(q) ||
        (p.author || "").toLowerCase().includes(q)
    );
  }, [papers, collections, selectedCol, search]);

  const {
    page,
    setPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems: paginatedBookmarks,
  } = usePagination(filtered, 8, `${selectedCol}|${search}`);

  return (
    <PageScroll>
      <Card style={{ gap: 10, padding: 14 }}>
        <InputField
          value={search}
          onChangeText={setSearch}
          placeholder="Search saved papers..."
          leftIcon="search-outline"
        />

        <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
          <View style={{ flex: 1 }}>
            <InputField
              value={newColName}
              onChangeText={setNewColName}
              placeholder="New reading collection..."
            />
          </View>
          <Button title="Add" onPress={createCollection} small />
        </View>

        {collections.length > 0 ? (
          <View style={styles.chipRow}>
            <TouchableOpacity
              onPress={() => setSelectedCol("all")}
              style={[
                styles.filterPill,
                {
                  backgroundColor:
                    selectedCol === "all" ? colors.maroon : colors.surfaceMuted,
                  borderColor:
                    selectedCol === "all" ? colors.maroon : colors.borderStrong,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "600",
                  color: selectedCol === "all" ? "#FFF" : colors.text,
                }}
              >
                All ({papers.length})
              </Text>
            </TouchableOpacity>
            {collections.map((col) => (
              <TouchableOpacity
                key={col._id}
                onPress={() => setSelectedCol(col._id)}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor:
                      selectedCol === col._id ? colors.maroon : colors.surfaceMuted,
                    borderColor:
                      selectedCol === col._id ? colors.maroon : colors.borderStrong,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "600",
                    color: selectedCol === col._id ? "#FFF" : colors.text,
                  }}
                >
                  {col.name} ({(col.papers || []).length})
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}
      </Card>

      {loading ? (
        <Card>
          <Text style={{ color: colors.textMuted }}>Loading bookmarks...</Text>
        </Card>
      ) : filtered.length === 0 ? (
        <EmptyBox
          icon="bookmark-outline"
          title={papers.length === 0 ? "No bookmarked papers yet" : "No matches"}
          description="Tap the star icon on any paper to save it here for quick reading."
          actionLabel={papers.length === 0 ? "Browse Research Papers" : undefined}
          onAction={papers.length === 0 ? onBrowse : undefined}
        />
      ) : (
        <>
          {paginatedBookmarks.map((paper) => (
            <PaperListItem
              key={paper._id}
              paper={{ ...paper, isBookmarked: true }}
              onOpen={onOpenPaper}
              onToggleBookmark={removeBookmark}
            />
          ))}

          <PaginationBar
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={setPage}
            itemLabel="bookmarks"
          />
        </>
      )}
    </PageScroll>
  );
}

export function ActivityHistoryScreen({ onOpenPaper }) {
  const { colors } = useApp();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/papers/recently-viewed")
      .then((res) => setItems(Array.isArray(res.data) ? res.data : []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageScroll>
      {loading ? (
        <Card>
          <Text style={{ color: colors.textMuted }}>Loading activity...</Text>
        </Card>
      ) : items.length === 0 ? (
        <EmptyBox
          icon="time-outline"
          title="No viewing activity yet"
          description="Research papers you open will be logged here."
        />
      ) : (
        items.map((paper) => (
          <TouchableOpacity key={paper._id} onPress={() => onOpenPaper(paper)}>
            <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View style={[styles.quickIcon, { backgroundColor: colors.maroonSoft }]}>
                <Ionicons name="book-outline" size={18} color={colors.maroon} />
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={{ fontWeight: "700", fontSize: 14, color: colors.text }}>
                  {paper.title}
                </Text>
                <Text style={{ fontSize: 12, color: colors.textMuted }}>
                  {paper.author} · {paper.course} · {paper.year}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </Card>
          </TouchableOpacity>
        ))
      )}
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  centerBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  heroWrap: {
    borderRadius: 16,
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowColor: "#142434",
        shadowOpacity: 0.18,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 6 },
      },
      android: {
        elevation: 4,
      },
      default: {
        boxShadow: "0 10px 26px rgba(20, 36, 52, 0.16)",
      },
    }),
  },
  heroOverlay: {
    backgroundColor: "rgba(22, 43, 66, 0.84)",
    padding: 18,
    gap: 10,
  },
  heroLogo: {
    width: 42,
    height: 42,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#8EAEC1",
    backgroundColor: "#FFFFFF",
  },
  heroTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  heroEyebrow: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
    color: "#B4D1E6",
  },
  heroTitle: {
    fontSize: 21,
    fontWeight: "700",
    color: "#FFFFFF",
    fontFamily: Platform.select({ ios: "Georgia", android: "serif", default: "Georgia" }),
  },
  heroProgPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    borderWidth: 1,
    borderColor: "rgba(142, 174, 193, 0.55)",
  },
  heroProgText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  heroSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    color: "rgba(235, 243, 250, 0.88)",
  },
  heroSearchRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  heroInputWrap: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  heroInput: {
    flex: 1,
    fontSize: 14,
    color: "#17222D",
    paddingVertical: 8,
  },
  heroSearchBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  quickRow: {
    flexDirection: "row",
    gap: 10,
  },
  quickCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 6,
    ...Platform.select({
      ios: {
        shadowColor: "#1F3142",
        shadowOpacity: 0.08,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 3 },
      },
      android: {
        elevation: 2,
      },
      default: {
        boxShadow: "0 4px 12px rgba(31, 49, 66, 0.07)",
      },
    }),
  },
  quickIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  quickTitle: {
    fontSize: 13.5,
    fontWeight: "700",
  },
  shortcutPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  squareBtn: {
    width: 44,
    height: 44,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  listRow: {
    paddingTop: 10,
    borderTopWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  metaGrid: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  metaCell: {
    width: "46%",
    flexGrow: 1,
  },
  metaLabel: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.7,
  },
  metaVal: {
    fontSize: 13,
    fontWeight: "600",
    marginTop: 2,
  },
});
