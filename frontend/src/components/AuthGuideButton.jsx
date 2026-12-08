import { useState } from "react";
import { CloseIcon, HelpIcon } from "./Icons";

function AuthGuideButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="auth-guide-trigger-wrap">
        <button
          type="button"
          className="auth-guide-trigger"
          onClick={() => setOpen(true)}
        >
          <HelpIcon size={15} />
          <span>How to Register &amp; Log In</span>
        </button>
      </div>

      {open && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-guide-modal-title"
          onClick={() => setOpen(false)}
        >
          <div
            className="modal-dialog"
            style={{ maxWidth: 460 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <h3 id="auth-guide-modal-title">How to Register &amp; Log In</h3>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close guide"
                onClick={() => setOpen(false)}
              >
                <CloseIcon size={18} />
              </button>
            </div>

            <div className="modal-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="auth-guide-box">
                <div className="auth-guide-title">1. Student Account (BSIT / BSIS)</div>
                <p className="field-hint" style={{ fontSize: "0.84rem", lineHeight: 1.5, color: "var(--text)" }}>
                  Select <strong>Register</strong>, stay on the <strong>Student</strong> tab, enter your Student ID, full name, BSIT or BSIS program, active email, and an 8+ character password. Enter the <strong>6-digit email OTP code</strong> on the next screen to activate your account.
                </p>
              </div>

              <div className="auth-guide-box">
                <div className="auth-guide-title">2. Faculty Reviewer Account</div>
                <p className="field-hint" style={{ fontSize: "0.84rem", lineHeight: 1.5, color: "var(--text)" }}>
                  On the Register page, switch to the <strong>Faculty Reviewer</strong> tab and fill in your academic rank, contact number, birthday, email, and password. Your account activates immediately for Colloquium access; paper approval in the Review Queue requires CICS Administrator authorization.
                </p>
              </div>

              <div className="auth-guide-box">
                <div className="auth-guide-title">3. Sign In &amp; Password Recovery</div>
                <p className="field-hint" style={{ fontSize: "0.84rem", lineHeight: 1.5, color: "var(--text)" }}>
                  Log in anytime using your registered email address and password. If you forget your password, click <strong>Forgot password?</strong> on the Sign In screen to verify via email OTP and set a new password.
                </p>
              </div>

              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setOpen(false)}
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default AuthGuideButton;
