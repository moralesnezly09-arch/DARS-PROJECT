import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function ProtectedRoute({ children, adminOnly = false, allowedRoles = null }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const getHomeForRole = (role) => {
    if (role === "admin") return "/admin";
    if (role === "faculty") return "/faculty";
    return "/";
  };

  if (adminOnly && user.role !== "admin") {
    return <Navigate to={getHomeForRole(user.role)} replace />;
  }

  if (Array.isArray(allowedRoles) && !allowedRoles.includes(user.role)) {
    return <Navigate to={getHomeForRole(user.role)} replace />;
  }

  return children;
}

export default ProtectedRoute;
