import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function NotFound() {
  const { user } = useAuth();
  const home = user ? (user.role === "admin" ? "/admin" : "/") : "/login";

  return (
    <div className="page">
      <div className="empty-state">
        <h2>Page not found</h2>
        <p>The page you're looking for doesn't exist or has been moved.</p>
        <Link to={home} className="download-button">
          Go back home
        </Link>
      </div>
    </div>
  );
}

export default NotFound;