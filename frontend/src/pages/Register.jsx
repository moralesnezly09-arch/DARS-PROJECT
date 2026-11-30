
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";

function EyeIcon({ visible }) {
  return visible ? (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 3l18 18" />
      <path d="M10.6 10.6a2 2 0 002.8 2.8" />
      <path d="M9.9 5.2A10.8 10.8 0 0112 5c5.5 0 9 7 9 7a15.5 15.5 0 01-3.1 3.8" />
      <path d="M6.2 6.2C4.1 7.7 3 10 3 12s3.5 7 9 7a9.5 9.5 0 002.9-.5" />
    </svg>
  ) : (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function Register() {
  const navigate = useNavigate();

  const [studentId, setStudentId] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!studentId.trim() || !name.trim() || !email.trim() || !password) {
      setError("Please complete all required fields.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await api.post("/auth/register", {
        studentId: studentId.trim(),
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      });

      const { challengeToken, email: maskedEmail } = response.data;

      if (!challengeToken) {
        throw new Error("Unable to start email verification.");
      }

      sessionStorage.setItem("pendingOtpChallenge", challengeToken);
      sessionStorage.setItem("pendingOtpEmail", maskedEmail || email.trim());
      sessionStorage.setItem("pendingOtpFlow", "signup");

      navigate("/verify-otp?flow=signup", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to start registration. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-form register-form" onSubmit={handleSubmit}>
        <span className="eyebrow-plain">ZPPSU RESEARCH ARCHIVE</span>

        <div className="auth-heading">
          <h2>Create an Account</h2>
          <p>Sign up to access and explore student research papers.</p>
        </div>

        {error && (
          <div className="error-message" role="alert">
            {error}
          </div>
        )}

        <div className="auth-field">
          <label htmlFor="register-student-id">Student ID</label>
          <input
            id="register-student-id"
            type="text"
            placeholder="Enter your student ID"
            value={studentId}
            onChange={(event) => setStudentId(event.target.value)}
            autoComplete="off"
            required
          />
        </div>

        <div className="auth-field">
          <label htmlFor="register-name">Full Name</label>
          <input
            id="register-name"
            type="text"
            placeholder="Enter your full name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
            required
          />
        </div>

        <div className="auth-field">
          <label htmlFor="register-email">Email Address</label>
          <input
            id="register-email"
            type="email"
            placeholder="Enter your email address"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
          />
        </div>

        <div className="auth-field">
          <label htmlFor="register-password">Password</label>

          <div className="password-input-wrap">
            <input
              id="register-password"
              type={showPassword ? "text" : "password"}
              placeholder="Create a password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((previous) => !previous)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              <EyeIcon visible={showPassword} />
            </button>
          </div>

          {password.length === 0 ? (
            <span className="password-hint">
              Password must be at least 8 characters.
            </span>
          ) : password.length < 8 ? (
            <span className="password-hint password-invalid">
              <span>!</span> Too short. {password.length}/8 characters
            </span>
          ) : (
            <span className="password-hint password-valid">
              <span>✓</span> Minimum password length met.
            </span>
          )}
        </div>

        <button type="submit" disabled={loading}>
          {loading ? "Sending Verification Code..." : "Sign Up"}
        </button>

        <details className="login-help">
          <summary>How to Sign In</summary>

          <div className="login-help-body">
            <ol>
              <li>Complete the registration form.</li>
              <li>Check your registered email for the verification code.</li>
              <li>Enter the code to verify your email and create your account.</li>
              <li>After verification, you will be signed in automatically.</li>
            </ol>

            <p>
              For your next visit, enter your registered email and password
              on the Log In page. You will not need another verification code.
            </p>

            <p>
              If you forget your password, use the Forgot Password option
              on the Log In page.
            </p>
          </div>
        </details>

        <div className="auth-switch">
          <p>Already have an account?</p>
          <Link to="/login">Log In</Link>
        </div>
      </form>
    </div>
  );
}

export default Register;