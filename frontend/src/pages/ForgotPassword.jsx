import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { EyeIcon } from "../components/Icons";

const RESEND_SECONDS = 30;

function ForgotPassword() {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const sendCode = async (event) => {
    if (event) event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const response = await api.post("/auth/forgot-password", {
        email: email.trim().toLowerCase(),
      });
      setMessage(response.data.message);
      setStep(2);
      setCooldown(RESEND_SECONDS);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to send the reset code. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!/^\d{6}$/.test(code)) {
      setError("Please enter the 6-digit code from your email.");
      return;
    }

    if (password.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const response = await api.post("/auth/reset-password", {
        email: email.trim().toLowerCase(),
        code,
        password,
      });
      setMessage(response.data.message || "Password reset successfully.");
      setTimeout(() => navigate("/login", { replace: true }), 1800);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to reset your password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      {step === 1 ? (
        <form className="auth-card" onSubmit={sendCode}>
          <div className="auth-brand-row">
            <img src="/logo.jpg" alt="CICS Logo" />
            <div>
              <span className="page-eyebrow">Account Recovery</span>
              <h1 className="auth-title">Forgot Password</h1>
            </div>
          </div>

          <p className="auth-subtitle">
            Enter your registered email address and we will send a 6-digit reset code.
          </p>

          {error && (
            <div className="alert alert-error" role="alert">
              <span>{error}</span>
            </div>
          )}

          <div className="field">
            <label htmlFor="reset-email">Registered Email</label>
            <input
              id="reset-email"
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "Sending Code..." : "Send Reset Code"}
          </button>

          <div className="auth-footer">
            Remember your password? <Link to="/login">Back to Login</Link>
          </div>
        </form>
      ) : (
        <form className="auth-card" onSubmit={resetPassword}>
          <div className="auth-brand-row">
            <img src="/logo.jpg" alt="CICS Logo" />
            <div>
              <span className="page-eyebrow">Reset Password</span>
              <h1 className="auth-title">Enter Reset Code</h1>
            </div>
          </div>

          <p className="auth-subtitle">
            Check <strong>{email}</strong> (including Spam) for your 6-digit code.
          </p>

          {message && (
            <div className="alert alert-success" role="status">
              <span>{message}</span>
            </div>
          )}

          {error && (
            <div className="alert alert-error" role="alert">
              <span>{error}</span>
            </div>
          )}

          <div className="field">
            <label htmlFor="reset-code">6-Digit Code</label>
            <input
              id="reset-code"
              className="input"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="000000"
              style={{ textAlign: "center", letterSpacing: "0.35em", fontWeight: 700 }}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="reset-new-password">New Password</label>
            <div className="password-wrap">
              <input
                id="reset-new-password"
                className="input"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                minLength={8}
                required
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                <EyeIcon visible={showPassword} size={18} />
              </button>
            </div>
          </div>

          <div className="field">
            <label htmlFor="reset-confirm-password">Confirm New Password</label>
            <input
              id="reset-confirm-password"
              className="input"
              type={showPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              minLength={8}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "Resetting Password..." : "Reset Password"}
          </button>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <button
              type="button"
              className="btn-link"
              onClick={() => sendCode()}
              disabled={loading || cooldown > 0}
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setStep(1);
                setCode("");
                setError("");
                setMessage("");
              }}
            >
              Change email
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default ForgotPassword;
