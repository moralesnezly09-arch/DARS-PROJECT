
import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import NotificationBell from "./NotificationBell";

const API_ORIGIN = `${window.location.protocol}//${window.location.hostname}:5000`;

const getProfilePictureUrl = (profilePicture) => {
  if (!profilePicture) return null;

  if (
    profilePicture.startsWith("http://") ||
    profilePicture.startsWith("https://")
  ) {
    return profilePicture;
  }

  return `${API_ORIGIN}${
    profilePicture.startsWith("/") ? "" : "/"
  }${profilePicture}`;
};

const Svg = ({ children, size = 18 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const PapersIcon = () => (
  <Svg>
    <path d="M5 2.5h6.5L16 7v9.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1z" />
    <path d="M11.5 2.5V7H16" />
    <path d="M7 11h6M7 14h4" />
  </Svg>
);

const DashboardIcon = () => (
  <Svg>
    <rect x="2.5" y="2.5" width="6" height="7.5" rx="1" />
    <rect x="11.5" y="2.5" width="6" height="4.5" rx="1" />
    <rect x="2.5" y="13" width="6" height="4.5" rx="1" />
    <rect x="11.5" y="10" width="6" height="7.5" rx="1" />
  </Svg>
);

const StudentsIcon = () => (
  <Svg>
    <circle cx="7.5" cy="6.8" r="3" />
    <path d="M2 16.5c0-3 2.4-5 5.5-5s5.5 2 5.5 5" />
    <circle cx="14.2" cy="7.6" r="2.3" />
    <path d="M14.5 11.6c2.2 0 3.9 1.5 3.9 3.9" />
  </Svg>
);

const CategoriesIcon = () => (
  <Svg>
    <path d="M2.5 5.5a1 1 0 0 1 1-1h4l1.7 2h7.3a1 1 0 0 1 1 1V15a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1V5.5z" />
  </Svg>
);

const StarIcon = () => (
  <Svg>
    <path d="M10 1.8l2.47 5.4 5.73.6-4.3 3.94 1.2 5.66L10 14.7l-5.1 2.7 1.2-5.66-4.3-3.94 5.73-.6L10 1.8z" />
  </Svg>
);

const ChartIcon = () => (
  <Svg>
    <path d="M3 17V3M3 17h14" />
    <path d="M6.5 14v-3.5M10 14V7M13.5 14v-5" />
  </Svg>
);

const MessagesIcon = () => (
  <Svg>
    <path d="M3 4.5A1.5 1.5 0 0 1 4.5 3h11A1.5 1.5 0 0 1 17 4.5v8a1.5 1.5 0 0 1-1.5 1.5H8l-4.5 3v-3.5A1.5 1.5 0 0 1 3 12V4.5z" />
    <path d="M6.5 7h7M6.5 10h5" />
  </Svg>
);

const HistoryIcon = () => (
  <Svg>
    <path d="M3.2 8a7 7 0 1 1-.1 4" />
    <path d="M3 3.5V8h4.5" />
    <path d="M10 5.5V10l3 1.8" />
  </Svg>
);

const HelpIcon = () => (
  <Svg>
    <circle cx="10" cy="10" r="7.5" />
    <path d="M7.9 7.9a2.2 2.2 0 1 1 3.2 2c-.7.4-1.1.9-1.1 1.7" />
    <circle cx="10" cy="14.2" r="0.6" fill="currentColor" />
  </Svg>
);

const InfoIcon = () => (
  <Svg>
    <circle cx="10" cy="10" r="7.5" />
    <path d="M10 9v5" />
    <circle cx="10" cy="6.4" r="0.6" fill="currentColor" />
  </Svg>
);

const SunIcon = () => (
  <Svg size={16}>
    <circle cx="10" cy="10" r="4" />
    <path d="M10 1.5v2M10 16.5v2M18.5 10h-2M3.5 10h-2M15.6 4.4l-1.4 1.4M5.8 14.2l-1.4 1.4M15.6 15.6l-1.4-1.4M5.8 5.8L4.4 4.4" />
  </Svg>
);

const MoonIcon = () => (
  <Svg size={16}>
    <path d="M16.5 12.3A7 7 0 0 1 7.7 3.5a7 7 0 1 0 8.8 8.8z" />
  </Svg>
);

const LogoutIcon = () => (
  <Svg size={16}>
    <path d="M8 3H4.5a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1H8" />
    <path d="M12.5 13.5 16 10l-3.5-3.5M16 10H7.5" />
  </Svg>
);

const MenuIcon = () => (
  <Svg size={22}>
    <path d="M3 5.5H17M3 10H17M3 14.5H17" />
  </Svg>
);

const CloseIcon = () => (
  <Svg size={22}>
    <path d="M5 5L15 15M15 5L5 15" />
  </Svg>
);

const RESOURCES = {
  label: "Resources",
  items: [
    { to: "/help", text: "Help & User Guide", icon: <HelpIcon /> },
    { to: "/about", text: "About DARS", icon: <InfoIcon /> },
  ],
};

function Sidebar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;

    const scrollY = window.scrollY;
    const body = document.body;

    const previousStyles = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
      overflow: body.style.overflow,
    };

    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    body.style.overflow = "hidden";

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      body.style.position = previousStyles.position;
      body.style.top = previousStyles.top;
      body.style.left = previousStyles.left;
      body.style.right = previousStyles.right;
      body.style.width = previousStyles.width;
      body.style.overflow = previousStyles.overflow;

      document.removeEventListener("keydown", handleEscape);
      window.scrollTo(0, scrollY);
    };
  }, [menuOpen]);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate("/login");
  };

  const closeMenu = () => setMenuOpen(false);

  const isActive = (path) => {
    if (path === "/") {
      return location.pathname === "/";
    }

    return location.pathname === path;
  };

  if (!user) return null;

  const profilePictureUrl = getProfilePictureUrl(user.profilePicture);

  const mainSection =
    user.role === "admin"
      ? {
          label: "Main",
          items: [
            {
              to: "/admin",
              text: "Dashboard",
              icon: <DashboardIcon />,
            },
            {
              to: "/admin/papers",
              text: "Research Papers",
              icon: <PapersIcon />,
            },
            {
              to: "/admin/students",
              text: "Students",
              icon: <StudentsIcon />,
            },
            {
              to: "/categories",
              text: "Categories",
              icon: <CategoriesIcon />,
            },
            {
              to: "/admin/analytics",
              text: "Analytics",
              icon: <ChartIcon />,
            },
            {
              to: "/admin/messages",
              text: "Messages",
              icon: <MessagesIcon />,
            },
          ],
        }
      : {
          label: "Search",
          items: [
            {
              to: "/",
              text: "Research Papers",
              icon: <PapersIcon />,
            },
            {
              to: "/categories",
              text: "Categories",
              icon: <CategoriesIcon />,
            },
            {
              to: "/bookmarks",
              text: "My Bookmarks",
              icon: <StarIcon />,
            },
            {
              to: "/activity-history",
              text: "My Activity",
              icon: <HistoryIcon />,
            },
            {
              to: "/messages",
              text: "Messages",
              icon: <MessagesIcon />,
            },
          ],
        };

  const sections = [mainSection, RESOURCES];

  return (
    <aside className={`sidebar ${menuOpen ? "sidebar-mobile-open" : ""}`}>
      <div className="sidebar-topbar">
        <Link
          to={user.role === "admin" ? "/admin" : "/"}
          className="sidebar-brand"
          onClick={closeMenu}
          aria-label="DARS home"
        >
          <span className="sidebar-brand-mark">DARS</span>
          <span className="sidebar-brand-sub">ZPPSU Research Archive</span>
        </Link>

        <div className="sidebar-topbar-actions">
          <NotificationBell />

          <button
            type="button"
            className="sidebar-menu-button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="dars-sidebar-navigation"
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close navigation menu"
          onClick={closeMenu}
        />
      )}

      <div
        id="dars-sidebar-navigation"
        className={`sidebar-collapsible ${
          menuOpen ? "sidebar-menu-open" : ""
        }`}
        aria-hidden={!menuOpen && window.innerWidth <= 780}
      >
        <nav className="sidebar-nav" aria-label="Main navigation">
          {sections.map((section) => (
            <div className="sidebar-section" key={section.label}>
              <span className="sidebar-section-label">
                {section.label}
              </span>

              {section.items.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={closeMenu}
                  className={`sidebar-link ${
                    isActive(item.to) ? "sidebar-link-active" : ""
                  }`}
                  aria-current={isActive(item.to) ? "page" : undefined}
                >
                  {item.icon}
                  <span>{item.text}</span>
                </Link>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-section">
            <span className="sidebar-section-label">Account</span>

            <Link
              to="/profile"
              onClick={closeMenu}
              className={`sidebar-link ${
                isActive("/profile") ? "sidebar-link-active" : ""
              }`}
              aria-current={
                isActive("/profile") ? "page" : undefined
              }
            >
              <div className="sidebar-avatar">
                {profilePictureUrl ? (
                  <img
                    src={profilePictureUrl}
                    alt=""
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  (user.name || "U").charAt(0).toUpperCase()
                )}
              </div>

              <span>My Profile</span>
            </Link>

            <button
              type="button"
              className="sidebar-link"
              onClick={toggleTheme}
            >
              {theme === "dark" ? <SunIcon /> : <MoonIcon />}
              <span>
                {theme === "dark" ? "Light Mode" : "Dark Mode"}
              </span>
            </button>

            <button
              type="button"
              className="sidebar-link sidebar-link-danger"
              onClick={handleLogout}
            >
              <LogoutIcon />
              <span>Log out</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;