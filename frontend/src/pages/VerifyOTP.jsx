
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

    const timer = setTimeout(() => {
      setCountdown((previous) => previous - 1);
    }, 1000);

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

      const response = await api.post("/auth/signup/resend", {
        challengeToken,
      });

      setMessage(
        response.data.message || "A new verification code has been sent."
      );

      setCountdown(response.data.resendAfter || 60);
      setOtp("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to resend the verification code."
      );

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
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-brand">
          <span className="eyebrow-plain">ZPPSU RESEARCH ARCHIVE</span>
          <img src="/logo.jpg" alt="ZPPSU Logo" />
        </div>

        <div className="auth-heading">
          <h2>Verify Your Email</h2>
          <p>
            One more step to complete your DARS registration.
          </p>
        </div>

        <p className="otp-email-notice">
          We sent a 6-digit verification code to:
          <strong>{maskedEmail}</strong>
        </p>

        {error && (
          <div className="error-message" role="alert">
            {error}
          </div>
        )}

        {message && (
          <div className="success-message" role="status">
            {message}
          </div>
        )}

        <div className="auth-field">
          <label htmlFor="verification-code">Verification Code</label>
          <input
            id="verification-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="Enter 6-digit code"
            value={otp}
            onChange={(event) =>
              setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))
            }
            maxLength={6}
            required
          />
        </div>

        <button type="submit" disabled={loading || otp.length !== 6}>
          {loading ? "Verifying..." : "Verify and Continue"}
        </button>

        <div className="otp-resend">
          <p>Didn't receive the code?</p>

          <button
            type="button"
            className="otp-resend-button"
            onClick={handleResend}
            disabled={countdown > 0 || resending}
          >
            {resending
              ? "Sending..."
              : countdown > 0
                ? `Resend code in ${countdown}s`
                : "Resend Verification Code"}
          </button>
        </div>

        <button
          type="button"
          className="otp-cancel-button"
          onClick={handleCancel}
          disabled={loading}
        >
          Cancel
        </button>

        <div className="auth-switch">
          <p>Having trouble?</p>
          <Link to="/register" onClick={clearPendingVerification}>
            Back to Sign Up
          </Link>
        </div>
      </form>
    </div>
  );
}

export default VerifyOTP;