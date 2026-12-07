import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

function VerifyOTP() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useState(60);

  const challengeToken = sessionStorage.getItem("pendingOtpChallenge");
  const maskedEmail = sessionStorage.getItem("pendingOtpEmail");

  useEffect(() => {
    if (!challengeToken || !maskedEmail) {
      navigate("/register", { replace: true });
    }
  }, [challengeToken, maskedEmail, navigate]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const clearPendingVerification = () => {
    sessionStorage.removeItem("pendingOtpChallenge");
    sessionStorage.removeItem("pendingOtpEmail");
    sessionStorage.removeItem("pendingOtpFlow");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter the complete 6-digit verification code.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setMessage("");

      const response = await api.post("/auth/signup/verify", {
        challengeToken,
        otp,
      });

      const { token, user } = response.data;
      if (!token || !user) {
        throw new Error("Incomplete verification response.");
      }

      clearPendingVerification();
      login(user, token);
      navigate("/", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to verify your email. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0 || resending) return;

    try {
      setResending(true);
      setError("");
      setMessage("");

      const response = await api.post("/auth/signup/resend", { challengeToken });
      setMessage(response.data.message || "A new verification code has been sent.");
      setCountdown(response.data.resendAfter || 60);
      setOtp("");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to resend verification code.");
      if (err.response?.data?.resendAfter) {
        setCountdown(err.response.data.resendAfter);
      }
    } finally {
      setResending(false);
    }
  };

  const handleCancel = () => {
    clearPendingVerification();
    navigate("/register", { replace: true });
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <div className="auth-brand-row">
          <img src="/logo.jpg" alt="CICS Logo" />
          <div>
            <span className="page-eyebrow">Email Verification</span>
            <h1 className="auth-title">Verify Your Account</h1>
          </div>
        </div>

        <p className="auth-subtitle">
          Enter the 6-digit code sent to <strong>{maskedEmail}</strong>. Code expires in 10 minutes.
        </p>

        {error && (
          <div className="alert alert-error" role="alert">
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="alert alert-success" role="status">
            <span>{message}</span>
          </div>
        )}

        <div className="field">
          <label htmlFor="verification-code">6-Digit Verification Code</label>
          <input
            id="verification-code"
            className="input"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="000000"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
            maxLength={6}
            style={{ textAlign: "center", letterSpacing: "0.35em", fontWeight: 700, fontSize: "1.15rem" }}
            required
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading || otp.length !== 6}>
          {loading ? "Verifying..." : "Verify & Create Account"}
        </button>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <button
            type="button"
            className="btn-link"
            onClick={handleResend}
            disabled={countdown > 0 || resending}
          >
            {resending
              ? "Sending..."
              : countdown > 0
              ? `Resend in ${countdown}s`
              : "Resend code"}
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleCancel}
            disabled={loading}
          >
            Cancel
          </button>
        </div>

        <div className="auth-footer">
          Wrong email?{" "}
          <Link to="/register" onClick={clearPendingVerification}>
            Back to Sign Up
          </Link>
        </div>
      </form>
    </div>
  );
}

export default VerifyOTP;
