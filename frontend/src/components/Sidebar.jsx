import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { getAssetUrl } from "../api/axios";
import NotificationBell from "./NotificationBell";
import {
  BellIcon,
  BookmarkIcon,
  CategoriesIcon,
  ChartIcon,
  CloseIcon,
  DashboardIcon,
  HelpIcon,
  HistoryIcon,
  HomeIcon,
  InfoIcon,
  LogoutIcon,
  MenuIcon,
  MessagesIcon,
  MoonIcon,
  PapersIcon,
  PlusIcon,
  SearchIcon,
  SettingsIcon,
  ShieldIcon,
  StudentsIcon,
  SunIcon,
  UserIcon,
} from "./Icons";

function getPageTitle(pathname, role) {
  if (pathname === "/") return role === "admin" ? "Dashboard" : "Home";
  if (pathname.startsWith("/papers/")) return "Paper Details";
  if (pathname === "/papers" || pathname === "/search") return "Research Papers";
  if (pathname === "/submit-paper") return "Submit Research";
  if (pathname === "/my-submissions") return "My Submissions";
  if (pathname.endsWith("/colloquium") || pathname === "/colloquium") {
    return "Colloquium";
  }
  if (pathname === "/categories") return "Categories";
  if (pathname === "/bookmarks") return "Bookmarks";
  if (pathname === "/activity-history") return "Activity History";
  if (pathname.startsWith("/messages")) return "Messages";
  if (pathname === "/notifications") return "Notifications";
  if (pathname === "/profile" || pathname === "/settings") {
    return "Profile & Settings";
  }
  if (pathname === "/help") return "Help Guide";
  if (pathname === "/about") return "About DARS";
  if (pathname === "/faculty") return "Faculty Workspace";
  if (pathname === "/faculty/reviews") return "Paper Review Queue";
  if (pathname === "/admin") return "Dashboard";
  if (pathname === "/admin/papers") return "Research Papers";
  if (pathname === "/admin/faculty") return "Faculty & Reviewers";
  if (pathname === "/admin/students") return "Students";
  if (pathname === "/admin/analytics") return "Analytics";
  if (pathname === "/admin/audit-logs") return "Audit Trail";
  if (pathname.startsWith("/admin/messages")) return "Messages";
  if (pathname === "/admin/settings") return "Settings";
  return "DARS";
}

function Sidebar({ children }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const isAdmin = user?.role === "admin";
  const isFaculty = user?.role === "faculty";
  const isStudent = !isAdmin && !isFaculty;
  const pageTitle = getPageTitle(location.pathname, user?.role);
  const avatarUrl = getAssetUrl(user?.profilePicture);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setDrawerOpen(false);
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [drawerOpen]);

  if (!user) return children;

  const isActive = (path) => {
    if (path === "/" || path === "/admin" || path === "/faculty") {
      return location.pathname === path;
    }
    if (path === "/papers" && location.pathname.startsWith("/papers")) {
      return true;
    }
    if (path === "/messages" && location.pathname.startsWith("/messages")) {
      return true;
    }
    if (
      path === "/admin/messages" &&
      location.pathname.startsWith("/admin/messages")
    ) {
      return true;
    }
    return location.pathname === path;
  };

  const handleLogout = () => {
    setDrawerOpen(false);
    logout();
    navigate("/login", { replace: true });
  };

  const primaryItems = isAdmin
    ? [
        { to: "/admin", label: "Dashboard", icon: <DashboardIcon /> },
        { to: "/admin/papers", label: "Research Papers", icon: <PapersIcon /> },
        { to: "/faculty/reviews", label: "Review Queue", icon: <PapersIcon /> },
        { to: "/admin/colloquium", label: "Colloquium", icon: <ChartIcon /> },
        { to: "/admin/faculty", label: "Faculty & Reviewers", icon: <StudentsIcon /> },
        { to: "/admin/students", label: "Students", icon: <StudentsIcon /> },
        { to: "/admin/analytics", label: "Analytics", icon: <ChartIcon /> },
        { to: "/admin/audit-logs", label: "Audit Trail", icon: <ShieldIcon /> },
        { to: "/admin/messages", label: "Messages", icon: <MessagesIcon /> },
        { to: "/notifications", label: "Notifications", icon: <BellIcon /> },
        { to: "/admin/settings", label: "Settings", icon: <SettingsIcon /> },
      ]
    : isFaculty
    ? [
        { to: "/faculty", label: "Faculty Home", icon: <DashboardIcon /> },
        { to: "/faculty/reviews", label: "Review Queue", icon: <PapersIcon /> },
        { to: "/faculty/colloquium", label: "Colloquium", icon: <ChartIcon /> },
        { to: "/papers", label: "Research Papers", icon: <SearchIcon /> },
        { to: "/submit-paper", label: "Submit Paper", icon: <PlusIcon /> },
        { to: "/my-submissions", label: "My Submissions", icon: <HistoryIcon /> },
        { to: "/notifications", label: "Notifications", icon: <BellIcon /> },
        { to: "/profile", label: "Profile & Settings", icon: <UserIcon /> },
      ]
    : [
        { to: "/", label: "Home", icon: <HomeIcon /> },
        { to: "/papers", label: "Research Papers", icon: <PapersIcon /> },
        { to: "/submit-paper", label: "Submit Paper", icon: <PlusIcon /> },
        { to: "/my-submissions", label: "My Submissions", icon: <HistoryIcon /> },
        { to: "/colloquium", label: "Colloquium", icon: <ChartIcon /> },
        { to: "/categories", label: "Categories", icon: <CategoriesIcon /> },
        { to: "/bookmarks", label: "Bookmarks", icon: <BookmarkIcon /> },
        { to: "/messages", label: "Messages", icon: <MessagesIcon /> },
        { to: "/notifications", label: "Notifications", icon: <BellIcon /> },
        { to: "/profile", label: "Profile & Settings", icon: <UserIcon /> },
      ];

  const secondaryItems = isAdmin || isFaculty
    ? [
        { to: "/categories", label: "Program Directory", icon: <CategoriesIcon /> },
        { to: "/help", label: "Help Guide", icon: <HelpIcon /> },
        { to: "/about", label: "About DARS", icon: <InfoIcon /> },
      ]
    : [
        { to: "/activity-history", label: "Activity History", icon: <HistoryIcon /> },
        { to: "/help", label: "Help Guide", icon: <HelpIcon /> },
        { to: "/about", label: "About DARS", icon: <InfoIcon /> },
      ];

  const studentBottomNav = [
    { to: "/", label: "Home", icon: <HomeIcon size={20} /> },
    { to: "/papers", label: "Search", icon: <SearchIcon size={20} /> },
    { to: "/messages", label: "Messages", icon: <MessagesIcon size={20} /> },
    { to: "/bookmarks", label: "Saved", icon: <BookmarkIcon size={20} /> },
    { to: "/profile", label: "Profile", icon: <UserIcon size={20} /> },
  ];

  const isChatRoute =
    location.pathname === "/messages/chat" ||
    location.pathname.startsWith("/admin/messages/");

  return (
    <div
      className={`app-shell ${isStudent && !isChatRoute ? "has-bottom-nav" : ""} ${
        isChatRoute ? "is-chat-route" : ""
      }`.trim()}
    >
      {drawerOpen && (
        <button
          type="button"
          className="nav-backdrop"
          aria-label="Close navigation menu"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      <aside
        id="dars-navigation-drawer"
        className={`sidebar ${drawerOpen ? "sidebar-open" : ""} ${
          collapsed ? "sidebar-collapsed" : ""
        }`}
        aria-label="Primary navigation"
      >
        <div className="sidebar-header">
          <Link
            to={isAdmin ? "/admin" : isFaculty ? "/faculty" : "/"}
            className="sidebar-brand"
            onClick={() => setDrawerOpen(false)}
            title="DARS — CICS Research Archive"
          >
            <img src="/logo.jpg" alt="CICS Logo" className="sidebar-logo" />
            <div className="sidebar-brand-copy">
              <span className="sidebar-brand-mark">DARS</span>
              <span className="sidebar-brand-sub">CICS Research Archive</span>
            </div>
          </Link>

          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <MenuIcon size={17} />
          </button>

          <button
            type="button"
            className="sidebar-close-btn"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation menu"
          >
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="sidebar-scroll">
          <div className="sidebar-section">
            <span className="sidebar-section-label">
              {isAdmin ? "Administration" : isFaculty ? "Faculty" : "Menu"}
            </span>
            <nav className="sidebar-nav">
              {primaryItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setDrawerOpen(false)}
                  title={collapsed ? item.label : undefined}
                  className={`sidebar-link ${
                    isActive(item.to) ? "sidebar-link-active" : ""
                  }`}
                  aria-current={isActive(item.to) ? "page" : undefined}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              ))}
            </nav>
          </div>

          <div className="sidebar-section">
            <span className="sidebar-section-label">Resources</span>
            <nav className="sidebar-nav">
              {secondaryItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setDrawerOpen(false)}
                  title={collapsed ? item.label : undefined}
                  className={`sidebar-link ${
                    isActive(item.to) ? "sidebar-link-active" : ""
                  }`}
                  aria-current={isActive(item.to) ? "page" : undefined}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              ))}
            </nav>
          </div>
        </div>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-link"
            onClick={toggleTheme}
            title={collapsed ? (theme === "dark" ? "Light Mode" : "Dark Mode") : undefined}
          >
            {theme === "dark" ? <SunIcon /> : <MoonIcon />}
            <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
          </button>

          <button
            type="button"
            className="sidebar-link sidebar-link-danger"
            onClick={handleLogout}
            title={collapsed ? "Log out" : undefined}
          >
            <LogoutIcon />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      <div className="app-workspace">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="topbar-menu-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              aria-controls="dars-navigation-drawer"
            >
              <MenuIcon size={20} />
            </button>

            <Link
              to={isAdmin ? "/admin" : isFaculty ? "/faculty" : "/"}
              className="topbar-mobile-logo"
              aria-label="DARS Home"
            >
              <img src="/logo.jpg" alt="CICS Logo" />
            </Link>

            <div className="topbar-title-group">
              <span className="topbar-unit">DARS · CICS ARCHIVE</span>
              <h1 className="topbar-title">{pageTitle}</h1>
            </div>
          </div>

          <div className="topbar-right">
            <div className="topbar-bell-wrap">
              <NotificationBell />
            </div>

            <Link
              to={isAdmin ? "/admin/settings" : "/profile"}
              className="topbar-profile-pill"
              aria-label="Open profile and settings"
            >
              <span className="topbar-avatar">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt=""
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  (user.name || "U").charAt(0).toUpperCase()
                )}
              </span>

              <span className="topbar-user-meta">
                <strong>{user.name || "User"}</strong>
                <small>
                  {isAdmin
                    ? "Administrator"
                    : isFaculty
                    ? user.academicRank || "CICS Faculty"
                    : user.program || "Student"}
                </small>
              </span>
            </Link>
          </div>
        </header>

        <main className="app-content">{children}</main>

        {isStudent && !isChatRoute && (
          <nav className="mobile-bottom-nav" aria-label="Student quick navigation">
            {studentBottomNav.map((item) => {
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`bottom-nav-item ${active ? "is-active" : ""}`}
                  aria-current={active ? "page" : undefined}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </div>
  );
}

export default Sidebar;
