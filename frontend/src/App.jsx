import { Routes, Route, useLocation, Navigate } from "react-router-dom";

import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";

import Sidebar from "./components/Sidebar";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import VerifyOTP from "./pages/VerifyOTP";

import Home from "./pages/Home";
import ResearchPapers from "./pages/ResearchPapers";
import PaperDetail from "./pages/PaperDetail";
import Bookmarks from "./pages/Bookmarks";
import Profile from "./pages/Profile";
import Categories from "./pages/Categories";
import HelpGuide from "./pages/HelpGuide";
import AboutDars from "./pages/AboutDars";
import Messages from "./pages/Messages";
import StudentChat from "./pages/StudentChat";
import MessageChat from "./pages/MessageChat";
import Notifications from "./pages/Notifications";
import ActivityHistory from "./pages/ActivityHistory";
import SubmitPaper from "./pages/SubmitPaper";
import MySubmissions from "./pages/MySubmissions";
import Colloquium from "./pages/Colloquium";

import FacultyDashboard from "./pages/FacultyDashboard";
import ReviewQueue from "./pages/ReviewQueue";
import FacultyManagement from "./pages/FacultyManagement";

import AdminHome from "./pages/AdminHome";
import AdminDashboard from "./pages/AdminDashboard";
import Students from "./pages/Students";
import Analytics from "./pages/Analytics";
import AuditLogs from "./pages/AuditLogs";

import NotFound from "./pages/NotFound";

function StudentOnly({ children }) {
  const { user } = useAuth();
  if (user?.role === "admin") {
    return <Navigate to="/admin" replace />;
  }
  if (user?.role === "faculty") {
    return <Navigate to="/faculty" replace />;
  }
  return children;
}

function AppContent() {
  const { user } = useAuth();
  const location = useLocation();

  const publicPages = ["/login", "/register", "/forgot-password", "/verify-otp"];
  const isPublicPage = publicPages.includes(location.pathname);
  const showShell = Boolean(user) && !isPublicPage;

  const routes = (
    <Routes>
      {/* Public Auth Routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/verify-otp" element={<VerifyOTP />} />

      {/* Student Dashboard & Archive Routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <StudentOnly>
              <Home />
            </StudentOnly>
          </ProtectedRoute>
        }
      />
      <Route
        path="/papers"
        element={
          <ProtectedRoute>
            <ResearchPapers />
          </ProtectedRoute>
        }
      />
      <Route
        path="/search"
        element={
          <ProtectedRoute>
            <ResearchPapers />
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
        path="/messages/chat"
        element={
          <ProtectedRoute>
            <StudentOnly>
              <StudentChat />
            </StudentOnly>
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
      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />

      {/* Student / Faculty Submission & Colloquium Routes */}
      <Route
        path="/submit-paper"
        element={
          <ProtectedRoute allowedRoles={["student", "faculty"]}>
            <SubmitPaper />
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-submissions"
        element={
          <ProtectedRoute allowedRoles={["student", "faculty"]}>
            <MySubmissions />
          </ProtectedRoute>
        }
      />
      <Route
        path="/colloquium"
        element={
          <ProtectedRoute>
            <Colloquium />
          </ProtectedRoute>
        }
      />

      {/* Faculty Routes */}
      <Route
        path="/faculty"
        element={
          <ProtectedRoute allowedRoles={["faculty"]}>
            <FacultyDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/reviews"
        element={
          <ProtectedRoute allowedRoles={["faculty", "admin"]}>
            <ReviewQueue />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/colloquium"
        element={
          <ProtectedRoute allowedRoles={["faculty", "admin"]}>
            <Colloquium />
          </ProtectedRoute>
        }
      />

      {/* Admin Routes */}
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
      <Route
        path="/admin/audit-logs"
        element={
          <ProtectedRoute adminOnly={true}>
            <AuditLogs />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/messages"
        element={
          <ProtectedRoute adminOnly={true}>
            <Messages />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/messages/:studentId"
        element={
          <ProtectedRoute adminOnly={true}>
            <MessageChat />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <ProtectedRoute adminOnly={true}>
            <Profile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/faculty"
        element={
          <ProtectedRoute adminOnly={true}>
            <FacultyManagement />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/colloquium"
        element={
          <ProtectedRoute adminOnly={true}>
            <Colloquium />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );

  return showShell ? <Sidebar>{routes}</Sidebar> : routes;
}

function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
