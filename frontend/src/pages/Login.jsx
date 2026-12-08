import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { EyeIcon } from "../components/Icons";

function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await api.post("/auth/login", {
        email: email.trim().toLowerCase(),
        password,
      });

      const { token, user } = response.data;
      if (!token || !user) {
        throw new Error("Incomplete login response from the server.");
      }

      login(user, token);
      if (user.role === "admin") navigate("/admin", { replace: true });
      else if (user.role === "faculty") navigate("/faculty", { replace: true });
      else navigate("/", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to log in. Please check your credentials and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <div className="auth-brand-row">
          <img src="/logo.jpg" alt="CICS Logo" />
          <div>
            <span className="page-eyebrow">CICS · Research Archive</span>
            <h1 className="auth-title">Sign in to DARS</h1>
          </div>
        </div>

        <p className="auth-subtitle">
          College of Information and Computing Sciences (BSIT &amp; BSIS) Digital Archiving and Retrieval System.
        </p>

        {error && (
          <div className="alert alert-error" role="alert">
            <span>{error}</span>
          </div>
        )}

        <div className="field">
          <label htmlFor="login-email">Email Address</label>
          <input
            id="login-email"
            className="input"
            type="email"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </div>

        <div className="field">
          <label htmlFor="login-password">Password</label>
          <div className="password-wrap">
            <input
              id="login-password"
              className="input"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              className="password-toggle-btn"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              <EyeIcon visible={showPassword} size={18} />
            </button>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <Link to="/forgot-password" className="btn-link">
            Forgot password?
          </Link>
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? "Signing in..." : "Log In"}
        </button>

        <div className="auth-footer">
          Need an account? <Link to="/register">Register (Student / Faculty)</Link>
        </div>

        <div className="auth-guide-box">
          <div className="auth-guide-title">How to Register &amp; Log In</div>
          <ul className="auth-guide-list">
            <li>
              <strong>Students (BSIT / BSIS):</strong> Click <strong>Register</strong>, fill in your Student ID, program, and active email, then verify with the <strong>6-digit email OTP</strong>.
            </li>
            <li>
              <strong>Faculty Reviewers:</strong> Select the <strong>Faculty Reviewer</strong> tab on registration for Colloquium access (paper approval requires Admin authorization).
            </li>
            <li>
              <strong>Sign In &amp; Recovery:</strong> Log in with your registered email and password, or click <strong>Forgot password?</strong> to reset via OTP.
            </li>
          </ul>
        </div>
      </form>
    </div>
  );
}

export default Login;
