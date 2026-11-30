import { Routes, Route, useLocation, Navigate } from "react-router-dom";

import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";

import Sidebar from "./components/Sidebar";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import VerifyOTP from "./pages/VerifyOTP";

import Home from "./pages/Home";
import PaperDetail from "./pages/PaperDetail";
import Bookmarks from "./pages/Bookmarks";
import Profile from "./pages/Profile";
import Categories from "./pages/Categories";
import HelpGuide from "./pages/HelpGuide";
import AboutDars from "./pages/AboutDars";
import Messages from "./pages/Messages";
import MessageChat from "./pages/MessageChat";
import Notifications from "./pages/Notifications";

import ActivityHistory from "./pages/ActivityHistory";

import AdminHome from "./pages/AdminHome";
import AdminDashboard from "./pages/AdminDashboard";
import Students from "./pages/Students";
import Analytics from "./pages/Analytics";

import NotFound from "./pages/NotFound";

import "./admin-polish.css";
import "./analytics-polish.css";
import "./auth-polish.css";

function StudentOnly({ children }) {
  const { user } = useAuth();

  if (user?.role === "admin") {
    return <Navigate to="/admin" replace />;
  }

  return children;
}

function AppContent() {
  const { user } = useAuth();
  const location = useLocation();

  const publicPages = [
    "/login",
    "/register",
    "/forgot-password",
    "/verify-otp",
  ];

  const isPublicPage = publicPages.includes(location.pathname);
  const showSidebar = Boolean(user) && !isPublicPage;

  return (
    <div
      className={showSidebar ? "app-shell" : "app-shell app-shell-public"}
      style={!showSidebar ? { display: "block" } : undefined}
    >
      {showSidebar && <Sidebar />}

      <main
        className="app-content"
        style={
          !showSidebar
            ? { width: "100%", marginLeft: 0 }
            : undefined
        }
      >
        <Routes>
          {/* Public Authentication Pages */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/verify-otp" element={<VerifyOTP />} />

          {/* Student Pages */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Home />
              </ProtectedRoute>
            }
          />

          <Route
            path="/categories"
            element={
              <ProtectedRoute>
                <Categories />
              </ProtectedRoute>
            }
          />

          <Route
            path="/papers/:id"
            element={
              <ProtectedRoute>
                <PaperDetail />
              </ProtectedRoute>
            }
          />

          <Route
            path="/bookmarks"
            element={
              <ProtectedRoute>
                <Bookmarks />
              </ProtectedRoute>
            }
          />

          <Route
            path="/notifications"
            element={
              <ProtectedRoute>
                <Notifications />
              </ProtectedRoute>
            }
          />

          <Route
            path="/activity-history"
            element={
              <ProtectedRoute>
                <StudentOnly>
                  <ActivityHistory />
                </StudentOnly>
              </ProtectedRoute>
            }
          />

          <Route
            path="/messages"
            element={
              <ProtectedRoute>
                <Messages />
              </ProtectedRoute>
            }
          />

          <Route
            path="/help"
            element={
              <ProtectedRoute>
                <HelpGuide />
              </ProtectedRoute>
            }
          />

          <Route
            path="/about"
            element={
              <ProtectedRoute>
                <AboutDars />
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />

          {/* Admin Pages */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute adminOnly={true}>
                <AdminHome />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/papers"
            element={
              <ProtectedRoute adminOnly={true}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/students"
            element={
              <ProtectedRoute adminOnly={true}>
                <Students />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/analytics"
            element={
              <ProtectedRoute adminOnly={true}>
                <Analytics />
              </ProtectedRoute>
            }
          />

          {/* Admin Messages Inbox */}
          <Route
            path="/admin/messages"
            element={
              <ProtectedRoute adminOnly={true}>
                <Messages />
              </ProtectedRoute>
            }
          />

          {/* Separate Chat Page for Each Student */}
          <Route
            path="/admin/messages/:studentId"
            element={
              <ProtectedRoute adminOnly={true}>
                <MessageChat />
              </ProtectedRoute>
            }
          />

          {/* Not Found */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;