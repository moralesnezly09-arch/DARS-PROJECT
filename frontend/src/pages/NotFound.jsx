import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function NotFound() {
  const { user } = useAuth();
  const home = user ? (user.role === "admin" ? "/admin" : "/") : "/login";

  return (
    <div className="empty-box" style={{ margin: "24px auto", maxWidth: 520 }}>
      <span className="page-eyebrow">404</span>
      <h3>Page not found</h3>
      <p>The page you are looking for does not exist or has been moved.</p>
      <Link to={home} className="btn btn-primary">
        Return Home
      </Link>
    </div>
  );
}

export default NotFound;
