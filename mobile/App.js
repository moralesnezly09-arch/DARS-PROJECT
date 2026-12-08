import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import api from "./src/api";
import { UserAvatar } from "./src/components/UI";
import { AuthProvider, useApp } from "./src/context/AuthContext";
import {
  ForgotPasswordScreen,
  LoginScreen,
  RegisterScreen,
  VerifyOTPScreen,
} from "./src/screens/AuthScreens";
import {
  ActivityHistoryScreen,
  BookmarksScreen,
  CategoriesScreen,
  PaperDetailScreen,
  ResearchPapersScreen,
  StudentHomeScreen,
} from "./src/screens/StudentScreens";
import {
  ChatScreen,
  ContentScreen,
  MessagesInboxScreen,
  NotificationsScreen,
  ProfileSettingsScreen,
} from "./src/screens/SharedScreens";
import {
  AdminAnalyticsScreen,
  AdminAuditLogsScreen,
  AdminDashboardScreen,
  AdminPapersScreen,
  AdminStudentsScreen,
} from "./src/screens/AdminScreens";
import {
  ColloquiumScreen,
  FacultyDashboardScreen,
  FacultyManagementScreen,
  MySubmissionsScreen,
  ReviewQueueScreen,
  SubmitPaperScreen,
} from "./src/screens/FeatureScreens";

const ZPPSU_LOGO = require("./assets/logo.jpg");
const SCHOOL_BG = require("./assets/school-bg.jpg");
const SIDEBAR_BG = require("./assets/sidebar-bg.png");

function getScreenTitle(route) {
  const map = {
    home: "Home",
    papers: "Research Papers",
    "paper-detail": "Paper Details",
    "submit-paper": "Submit Research",
    "my-submissions": "My Submissions",
    colloquium: "Colloquium",
    categories: "Categories",
    bookmarks: "Bookmarks",
    activity: "Activity History",
    messages: "Messages",
    chat: "Conversation",
    notifications: "Notifications",
    profile: "Profile & Settings",
    content: "DARS Resources",
    "faculty-dashboard": "Faculty Home",
    "faculty-reviews": "Review Queue",
    "admin-dashboard": "Dashboard",
    "admin-papers": "Research Papers",
    "admin-faculty": "Faculty & Reviewers",
    "admin-students": "Students",
    "admin-analytics": "Analytics",
    "admin-audit": "Audit Trail",
    "admin-messages": "Messages",
    "admin-settings": "Settings",
  };
  return map[route] || "DARS";
}

function AuthenticatedApp() {
  const { user, theme, colors, logout, toggleTheme } = useApp();
  const insets = useSafeAreaInsets();
  const isAdmin = user?.role === "admin";
  const isFaculty = user?.role === "faculty";
  const defaultRoute = isAdmin
    ? "admin-dashboard"
    : isFaculty
    ? "faculty-dashboard"
    : "home";

  const [route, setRoute] = useState(defaultRoute);
  const [previousRoute, setPreviousRoute] = useState(defaultRoute);
  const [paperFilters, setPaperFilters] = useState({});
  const [selectedPaperId, setSelectedPaperId] = useState(null);
  const [chatTarget, setChatTarget] = useState(null);
  const [contentKey, setContentKey] = useState("help");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    setRoute(defaultRoute);
  }, [defaultRoute]);

  useEffect(() => {
    const loadUnread = () => {
      api
        .get("/notifications")
        .then((res) => setUnreadCount(Number(res.data?.unreadCount || 0)))
        .catch(() => {});
    };
    loadUnread();
    const id = setInterval(loadUnread, 30000);
    return () => clearInterval(id);
  }, [route]);

  const navigate = (nextRoute) => {
    setPreviousRoute(route);
    setRoute(nextRoute);
    setDrawerOpen(false);
  };

  const openPaper = (paper) => {
    setPreviousRoute(route);
    setSelectedPaperId(paper._id || paper.id);
    setRoute("paper-detail");
  };

  const goToPapers = (filters = {}) => {
    setPaperFilters(filters);
    navigate("papers");
  };

  const openChat = (target) => {
    setPreviousRoute(route);
    setChatTarget(target);
    setRoute("chat");
  };

  const openContent = (key) => {
    setPreviousRoute(route);
    setContentKey(key);
    setRoute("content");
    setDrawerOpen(false);
  };

  const studentTabs = [
    { key: "home", label: "Home", icon: "home-outline", activeIcon: "home" },
    { key: "papers", label: "Search", icon: "search-outline", activeIcon: "search" },
    { key: "messages", label: "Messages", icon: "chatbubble-outline", activeIcon: "chatbubble" },
    { key: "bookmarks", label: "Saved", icon: "bookmark-outline", activeIcon: "bookmark" },
    { key: "profile", label: "Profile", icon: "person-outline", activeIcon: "person" },
  ];

  const adminTabs = [
    { key: "admin-dashboard", label: "Dashboard", icon: "grid-outline", activeIcon: "grid" },
    { key: "admin-papers", label: "Papers", icon: "document-text-outline", activeIcon: "document-text" },
    { key: "admin-students", label: "Students", icon: "people-outline", activeIcon: "people" },
    { key: "admin-messages", label: "Inbox", icon: "chatbubbles-outline", activeIcon: "chatbubbles" },
    { key: "admin-settings", label: "Settings", icon: "settings-outline", activeIcon: "settings" },
  ];

  const facultyTabs = [
    { key: "faculty-dashboard", label: "Home", icon: "grid-outline", activeIcon: "grid" },
    { key: "faculty-reviews", label: "Reviews", icon: "shield-checkmark-outline", activeIcon: "shield-checkmark" },
    { key: "colloquium", label: "Congress", icon: "ribbon-outline", activeIcon: "ribbon" },
    { key: "papers", label: "Archive", icon: "search-outline", activeIcon: "search" },
    { key: "profile", label: "Profile", icon: "person-outline", activeIcon: "person" },
  ];

  const drawerItems = isAdmin
    ? [
        { key: "admin-dashboard", label: "Dashboard", icon: "grid-outline" },
        { key: "admin-papers", label: "Research Papers", icon: "document-text-outline" },
        { key: "faculty-reviews", label: "Review Queue", icon: "shield-checkmark-outline" },
        { key: "colloquium", label: "Colloquium", icon: "ribbon-outline" },
        { key: "admin-faculty", label: "Faculty & Reviewers", icon: "people-circle-outline" },
        { key: "admin-students", label: "Students", icon: "people-outline" },
        { key: "admin-analytics", label: "Analytics", icon: "bar-chart-outline" },
        { key: "admin-audit", label: "Audit Trail", icon: "lock-closed-outline" },
        { key: "admin-messages", label: "Messages", icon: "chatbubbles-outline" },
        { key: "notifications", label: "Notifications", icon: "notifications-outline" },
        { key: "admin-settings", label: "Settings", icon: "settings-outline" },
      ]
    : isFaculty
    ? [
        { key: "faculty-dashboard", label: "Faculty Home", icon: "grid-outline" },
        { key: "faculty-reviews", label: "Review Queue", icon: "shield-checkmark-outline" },
        { key: "colloquium", label: "Colloquium", icon: "ribbon-outline" },
        { key: "papers", label: "Research Papers", icon: "document-text-outline" },
        { key: "submit-paper", label: "Submit Paper", icon: "cloud-upload-outline" },
        { key: "my-submissions", label: "My Submissions", icon: "folder-open-outline" },
        { key: "notifications", label: "Notifications", icon: "notifications-outline" },
        { key: "profile", label: "Profile & Settings", icon: "person-outline" },
      ]
    : [
        { key: "home", label: "Home", icon: "home-outline" },
        { key: "papers", label: "Research Papers", icon: "document-text-outline" },
        { key: "submit-paper", label: "Submit Paper", icon: "cloud-upload-outline" },
        { key: "my-submissions", label: "My Submissions", icon: "folder-open-outline" },
        { key: "colloquium", label: "Colloquium", icon: "ribbon-outline" },
        { key: "categories", label: "Categories", icon: "folder-outline" },
        { key: "bookmarks", label: "Bookmarks", icon: "bookmark-outline" },
        { key: "activity", label: "Activity History", icon: "time-outline" },
        { key: "messages", label: "Messages", icon: "chatbubble-outline" },
        { key: "notifications", label: "Notifications", icon: "notifications-outline" },
        { key: "profile", label: "Profile & Settings", icon: "person-outline" },
      ];

  const renderScreen = () => {
    switch (route) {
      case "home":
        return (
          <StudentHomeScreen
            onOpenPaper={openPaper}
            onGoToPapers={goToPapers}
            onOpenRoute={navigate}
          />
        );
      case "papers":
        return (
          <ResearchPapersScreen
            initialFilters={paperFilters}
            onOpenPaper={openPaper}
          />
        );
      case "paper-detail":
        return (
          <PaperDetailScreen
            paperId={selectedPaperId}
            onBack={() =>
              navigate(
                previousRoute === "paper-detail" ? "papers" : previousRoute
              )
            }
            onOpenPaper={openPaper}
          />
        );
      case "categories":
        return (
          <CategoriesScreen
            onSelectProgram={(program) => goToPapers({ course: program })}
          />
        );
      case "submit-paper":
        return <SubmitPaperScreen onDone={() => navigate("my-submissions")} />;
      case "my-submissions":
        return (
          <MySubmissionsScreen
            onOpenPaper={openPaper}
            onSubmitNew={() => navigate("submit-paper")}
          />
        );
      case "colloquium":
        return <ColloquiumScreen />;
      case "faculty-dashboard":
        return <FacultyDashboardScreen onNavigate={navigate} />;
      case "faculty-reviews":
        return <ReviewQueueScreen />;
      case "admin-faculty":
        return <FacultyManagementScreen />;
      case "bookmarks":
        return (
          <BookmarksScreen
            onOpenPaper={openPaper}
            onBrowse={() => goToPapers({})}
          />
        );
      case "activity":
        return <ActivityHistoryScreen onOpenPaper={openPaper} />;
      case "messages":
      case "admin-messages":
        return <MessagesInboxScreen onOpenChat={openChat} />;
      case "chat":
        return (
          <ChatScreen
            target={chatTarget}
            onBack={() => navigate(isAdmin ? "admin-messages" : "messages")}
          />
        );
      case "notifications":
        return (
          <NotificationsScreen
            onNavigateRoute={navigate}
            onOpenPaper={openPaper}
            onUnreadCountChange={setUnreadCount}
          />
        );
      case "profile":
      case "admin-settings":
        return <ProfileSettingsScreen onOpenContent={openContent} />;
      case "content":
        return (
          <ContentScreen
            contentKey={contentKey}
            onBack={() => navigate(isAdmin ? "admin-settings" : "profile")}
          />
        );
      case "admin-dashboard":
        return <AdminDashboardScreen onNavigate={navigate} />;
      case "admin-papers":
        return <AdminPapersScreen />;
      case "admin-students":
        return <AdminStudentsScreen onOpenChat={openChat} />;
      case "admin-analytics":
        return <AdminAnalyticsScreen />;
      case "admin-audit":
        return <AdminAuditLogsScreen />;
      default:
        return null;
    }
  };

  const activeTabs = isAdmin
    ? adminTabs
    : isFaculty
    ? facultyTabs
    : studentTabs;

  return (
    <SafeAreaView
      edges={["left", "right"]}
      style={[styles.safeRoot, { backgroundColor: colors.bg }]}
    >
      <StatusBar style="light" />

      {/* Main Screen Body with CICS Architectural Background */}
      <ImageBackground
        source={SCHOOL_BG}
        resizeMode="cover"
        style={{ flex: 1 }}
      >
        <View
          style={{
            flex: 1,
            backgroundColor:
              theme === "dark"
                ? "rgba(13, 20, 28, 0.90)"
                : "rgba(241, 246, 251, 0.87)",
          }}
        >
          {/* Architectural CICS Mobile Header */}
          <ImageBackground
            source={SIDEBAR_BG}
            resizeMode="cover"
            style={[styles.headerBg, { paddingTop: insets.top + 8 }]}
            imageStyle={{ borderBottomLeftRadius: 20, borderBottomRightRadius: 20 }}
          >
            <View style={styles.header}>
              <TouchableOpacity
                onPress={() => setDrawerOpen(true)}
                style={styles.headerBtn}
                accessibilityLabel="Open navigation menu"
              >
                <Ionicons name="menu-outline" size={23} color="#FFFFFF" />
              </TouchableOpacity>

              <View style={styles.headerBrandLogoWrap}>
                <Image source={ZPPSU_LOGO} style={styles.headerBrandLogo} />
              </View>

              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.headerUnit} numberOfLines={1}>
                  DARS · CICS ARCHIVE
                </Text>
                <Text style={styles.headerTitle} numberOfLines={1}>
                  {getScreenTitle(route)}
                </Text>
              </View>

              <View style={styles.headerRightGroup}>
                <TouchableOpacity
                  onPress={() => navigate("notifications")}
                  style={[
                    styles.headerBtn,
                    unreadCount > 0 && {
                      backgroundColor: "rgba(239, 68, 68, 0.28)",
                      borderColor: "rgba(252, 165, 165, 0.65)",
                    },
                  ]}
                  accessibilityLabel="Open notifications"
                >
                  <Ionicons
                    name={unreadCount > 0 ? "notifications" : "notifications-outline"}
                    size={21}
                    color="#FFFFFF"
                  />
                  {unreadCount > 0 ? (
                    <View
                      style={[
                        styles.badgeDot,
                        {
                          backgroundColor: "#DC2626",
                          borderWidth: 1.5,
                          borderColor: "#FFFFFF",
                        },
                      ]}
                    >
                      <Text style={styles.badgeDotText}>
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </Text>
                    </View>
                  ) : null}
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => navigate(isAdmin ? "admin-settings" : "profile")}
                  style={[
                    styles.headerAvatar,
                    { backgroundColor: colors.maroon, borderColor: colors.gold },
                  ]}
                  accessibilityLabel="Open profile"
                >
                  <UserAvatar
                    name={user?.name}
                    profilePicture={user?.profilePicture}
                    size={37}
                  />
                </TouchableOpacity>
              </View>
            </View>
          </ImageBackground>

          <View style={{ flex: 1 }}>{renderScreen()}</View>
        </View>
      </ImageBackground>

      {/* Fixed Bottom Tab Bar (hidden inside active 1-on-1 chat so composer stays pinned) */}
      {route !== "chat" && (
        <View
          style={[
            styles.bottomBar,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              paddingBottom: Math.max(insets.bottom, 6),
              minHeight: 60 + Math.max(insets.bottom, 6),
            },
          ]}
        >
          {activeTabs.map((tab) => {
            const active = route === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => navigate(tab.key)}
                style={styles.tabItem}
                activeOpacity={0.75}
              >
                <View
                  style={[
                    styles.tabIconPill,
                    active && { backgroundColor: colors.maroonSoft },
                  ]}
                >
                  <Ionicons
                    name={active ? tab.activeIcon : tab.icon}
                    size={20}
                    color={active ? colors.maroon : colors.textMuted}
                  />
                </View>
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: active ? "700" : "500",
                    color: active ? colors.maroon : colors.textMuted,
                  }}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Collapsible Navigation Drawer */}
      <Modal
        visible={drawerOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setDrawerOpen(false)}
      >
        <View style={styles.drawerOverlay}>
          <ImageBackground
            source={SIDEBAR_BG}
            resizeMode="cover"
            style={styles.drawerPanel}
          >
            <View
              style={[
                styles.drawerInnerScrim,
                {
                  backgroundColor: "rgba(20, 36, 52, 0.88)",
                  paddingTop: insets.top,
                  paddingBottom: insets.bottom,
                },
              ]}
            >
              <View style={styles.drawerHead}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <Image
                    source={ZPPSU_LOGO}
                    style={[styles.drawerLogo, { borderColor: colors.gold }]}
                  />
                  <View>
                    <Text style={styles.drawerBrand}>DARS</Text>
                    <Text style={styles.drawerSub}>CICS Research Archive</Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => setDrawerOpen(false)} hitSlop={8}>
                  <Ionicons name="close" size={24} color="#FFFFFF" />
                </TouchableOpacity>
              </View>

              <ScrollView style={{ flex: 1, paddingHorizontal: 10 }}>
                {drawerItems.map((item) => {
                  const active = route === item.key;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      onPress={() => navigate(item.key)}
                      style={[
                        styles.drawerLink,
                        active && {
                          backgroundColor: colors.maroon,
                          borderLeftWidth: 3,
                          borderLeftColor: colors.gold,
                        },
                      ]}
                    >
                      <Ionicons name={item.icon} size={19} color="#FFFFFF" />
                      <Text style={styles.drawerLinkText}>{item.label}</Text>
                    </TouchableOpacity>
                  );
                })}

                <View style={styles.drawerDivider} />

                <TouchableOpacity
                  onPress={() => openContent("help")}
                  style={styles.drawerLink}
                >
                  <Ionicons name="help-circle-outline" size={19} color="#FFFFFF" />
                  <Text style={styles.drawerLinkText}>Help & User Guide</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => openContent("about")}
                  style={styles.drawerLink}
                >
                  <Ionicons name="information-circle-outline" size={19} color="#FFFFFF" />
                  <Text style={styles.drawerLinkText}>About DARS</Text>
                </TouchableOpacity>
              </ScrollView>

              <View style={styles.drawerFoot}>
                <TouchableOpacity onPress={toggleTheme} style={styles.drawerLink}>
                  <Ionicons
                    name={theme === "dark" ? "sunny-outline" : "moon-outline"}
                    size={19}
                    color="#FFFFFF"
                  />
                  <Text style={styles.drawerLinkText}>
                    {theme === "dark" ? "Light Mode" : "Dark Mode"}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={logout} style={styles.drawerLink}>
                  <Ionicons name="log-out-outline" size={19} color="#FFC2C8" />
                  <Text style={[styles.drawerLinkText, { color: "#FFC2C8" }]}>
                    Log Out
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </ImageBackground>

          <TouchableOpacity
            style={{ flex: 1 }}
            onPress={() => setDrawerOpen(false)}
          />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function RootNavigator() {
  const { user, bootstrapped, colors } = useApp();
  const [authScreen, setAuthScreen] = useState("login");
  const [pendingOtp, setPendingOtp] = useState(null);

  if (!bootstrapped) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.bg,
        }}
      >
        <ActivityIndicator size="large" color={colors.maroon} />
      </View>
    );
  }

  if (user) {
    return <AuthenticatedApp />;
  }

  if (authScreen === "register") {
    return (
      <RegisterScreen
        onNavigate={setAuthScreen}
        onStartOtp={(data) => {
          setPendingOtp(data);
          setAuthScreen("otp");
        }}
      />
    );
  }

  if (authScreen === "otp" && pendingOtp) {
    return (
      <VerifyOTPScreen
        pendingOtp={pendingOtp}
        onCancel={() => {
          setPendingOtp(null);
          setAuthScreen("register");
        }}
      />
    );
  }

  if (authScreen === "forgot") {
    return <ForgotPasswordScreen onNavigate={setAuthScreen} />;
  }

  return <LoginScreen onNavigate={setAuthScreen} />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeRoot: {
    flex: 1,
  },
  headerBg: {
    backgroundColor: "#16293C",
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowColor: "#0D1A26",
        shadowOpacity: 0.24,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
      },
      android: {
        elevation: 6,
      },
      default: {
        boxShadow: "0 6px 18px rgba(13, 26, 38, 0.22)",
      },
    }),
  },
  header: {
    minHeight: 88,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 18,
    backgroundColor: "rgba(21, 39, 58, 0.88)",
    borderBottomWidth: 2,
    borderBottomColor: "rgba(142, 174, 193, 0.45)",
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  headerBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.24)",
    backgroundColor: "rgba(255, 255, 255, 0.14)",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  headerBrandLogoWrap: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#8EAEC1",
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
  },
  headerBrandLogo: {
    width: "100%",
    height: "100%",
  },
  headerRightGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  headerUnit: {
    fontSize: 11.5,
    fontWeight: "700",
    letterSpacing: 0.9,
    color: "#D5E6F5",
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: "#FFFFFF",
    fontFamily: Platform.select({ ios: "Georgia", android: "serif", default: "Georgia" }),
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  badgeDot: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  badgeDotText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
  bottomBar: {
    borderTopWidth: 1,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingTop: 7,
    ...Platform.select({
      ios: {
        shadowColor: "#142434",
        shadowOpacity: 0.1,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: -3 },
      },
      android: {
        elevation: 8,
      },
      default: {
        boxShadow: "0 -4px 16px rgba(20, 36, 52, 0.08)",
      },
    }),
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  tabIconPill: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 999,
  },
  drawerOverlay: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "rgba(0,0,0,0.48)",
  },
  drawerPanel: {
    width: 288,
    height: "100%",
  },
  drawerInnerScrim: {
    flex: 1,
  },
  drawerHead: {
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.14)",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  drawerLogo: {
    width: 38,
    height: 38,
    borderRadius: 9,
    borderWidth: 1.5,
    backgroundColor: "#FFFFFF",
  },
  drawerBrand: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "700",
    letterSpacing: 1,
  },
  drawerSub: {
    color: "rgba(255,255,255,0.78)",
    fontSize: 11,
  },
  drawerLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 8,
    marginTop: 4,
  },
  drawerLinkText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  drawerDivider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.14)",
    marginVertical: 10,
  },
  drawerFoot: {
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.14)",
  },
});
