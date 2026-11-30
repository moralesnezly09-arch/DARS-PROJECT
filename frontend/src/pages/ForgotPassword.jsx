import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";

const RESEND_SECONDS = 30;

function ForgotPassword() {
  const navigate = useNavigate();

  const [step, setStep] = useState(1); // 1 = email, 2 = code + new password
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0); // seconds until "Resend" is allowed

  // Counts the resend timer down, one second at a time.
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  // Asks the server to email a 6-digit code. Also used by "Resend code".
  const sendCode = async (e) => {
    if (e) e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const response = await api.post("/auth/forgot-password", { email });
      setMessage(response.data.message);
      setStep(2);
      setCooldown(RESEND_SECONDS);
    } catch (err) {
      // Server problems get a clear message; a stopped backend has no response at all.
      setError(
        err.response?.data?.message ||
          "Can't reach the server. Make sure the backend is running, then try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (code.length !== 6) {
      setError("Enter the 6-digit code from your email.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const response = await api.post("/auth/reset-password", { email, code, password });
      setMessage(response.data.message);
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Can't reach the server. Make sure the backend is running, then try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      {step === 1 ? (
        <form className="auth-form" onSubmit={sendCode}>
          <h2>Forgot Password</h2>

          <ol className="reset-steps">
            <li className="current">Enter the Gmail you registered with</li>
            <li>Check your inbox for a 6-digit code</li>
            <li>Enter the code and choose a new password</li>
          </ol>

          {error && <p className="error-message">{error}</p>}

          <label>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="yourname@gmail.com"
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? "Sending code..." : "Send code to my email"}
          </button>

          <p>
            <Link to="/login">Back to Login</Link>
          </p>
        </form>
      ) : (
        <form className="auth-form" onSubmit={resetPassword}>
          <h2>Enter your code</h2>

          <ol className="reset-steps">
            <li>Enter the Gmail you registered with</li>
            <li className="current">Check your inbox for a 6-digit code</li>
            <li className="current">Enter the code and choose a new password</li>
          </ol>

          {message && <p className="success-message">{message}</p>}
          {error && <p className="error-message">{error}</p>}

          <p className="field-hint" style={{ marginTop: 0 }}>
            If <strong>{email}</strong> is registered, we sent it a 6-digit code (valid for 10
            minutes). Check the Spam folder too. No email? Make sure you typed the same Gmail you
            registered with.
          </p>

          <label>6-digit code</label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            className="code-input"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            placeholder="000000"
            required
          />

          <label>New password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />

          <label>Confirm new password</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            minLength={6}
          />

          <button type="submit" disabled={loading}>
            {loading ? "Saving..." : "Reset password"}
          </button>

          <button
            type="button"
            className="auth-link-button"
            onClick={() => sendCode()}
            disabled={loading || cooldown > 0}
          >
            {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
          </button>
          <button
            type="button"
            className="auth-link-button"
            onClick={() => {
              setStep(1);
              setCode("");
              setError("");
              setMessage("");
            }}
          >
            Use a different email
          </button>
        </form>
      )}
    </div>
  );
}

export default ForgotPassword;