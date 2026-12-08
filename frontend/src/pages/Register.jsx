import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { CICS_PROGRAMS } from "../constants/academic";
import { EyeIcon } from "../components/Icons";

const ACADEMIC_RANKS = [
  "Instructor I",
  "Instructor II",
  "Instructor III",
  "Assistant Professor I",
  "Assistant Professor II",
  "Assistant Professor III",
  "Assistant Professor IV",
  "Associate Professor I",
  "Associate Professor II",
  "Associate Professor III",
  "Associate Professor IV",
  "Associate Professor V",
  "Professor I",
  "Professor II",
  "Professor III",
  "Visiting Lecturer",
];

function Register() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [accountType, setAccountType] = useState("student");

  const [studentId, setStudentId] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [program, setProgram] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [academicRank, setAcademicRank] = useState("");
  const [birthday, setBirthday] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleStudentSubmit = async (event) => {
    event.preventDefault();

    if (!studentId.trim() || !name.trim() || !email.trim() || !program || !password) {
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
        program,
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

  const handleFacultySubmit = async (event) => {
    event.preventDefault();

    if (
      !name.trim() ||
      !email.trim() ||
      !contactNumber.trim() ||
      !academicRank.trim() ||
      !birthday.trim() ||
      !password
    ) {
      setError("Please complete all required faculty fields.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await api.post("/auth/register-faculty", {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        contactNumber: contactNumber.trim(),
        academicRank: academicRank.trim(),
        birthday: birthday.trim(),
        program: program || "CICS",
        password,
      });

      const { token, user } = response.data;
      if (!token || !user) {
        throw new Error("Unable to complete faculty registration.");
      }

      login(user, token);
      navigate("/faculty", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to create faculty account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <form
        className="auth-card"
        style={{ maxWidth: 480 }}
        onSubmit={
          accountType === "student" ? handleStudentSubmit : handleFacultySubmit
        }
      >
        <div className="auth-brand-row">
          <img src="/logo.jpg" alt="CICS Logo" />
          <div>
            <span className="page-eyebrow">CICS · Account Registration</span>
            <h1 className="auth-title">
              {accountType === "student"
                ? "Create Student Account"
                : "Create Faculty Account"}
            </h1>
          </div>
        </div>

        <div className="tabs-bar" role="tablist" aria-label="Account type">
          <button
            type="button"
            role="tab"
            aria-selected={accountType === "student"}
            className={`tab-btn ${accountType === "student" ? "is-active" : ""}`}
            style={{ flex: 1, justifyContent: "center" }}
            onClick={() => {
              setAccountType("student");
              setError("");
            }}
          >
            Student
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={accountType === "faculty"}
            className={`tab-btn ${accountType === "faculty" ? "is-active" : ""}`}
            style={{ flex: 1, justifyContent: "center" }}
            onClick={() => {
              setAccountType("faculty");
              setError("");
            }}
          >
            Faculty Reviewer
          </button>
        </div>

        <p className="auth-subtitle">
          {accountType === "student"
            ? "College of Information and Computing Sciences (BSIT & BSIS)."
            : "Register a CICS faculty reviewer account. Admin authorization is required to approve or decline papers."}
        </p>

        {error && (
          <div className="alert alert-error" role="alert">
            <span>{error}</span>
          </div>
        )}

        {accountType === "student" && (
          <div className="field">
            <label htmlFor="register-student-id">Student ID</label>
            <input
              id="register-student-id"
              className="input"
              type="text"
              placeholder="e.g. 2023-00123"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              autoComplete="off"
              required
            />
          </div>
        )}

        <div className="field">
          <label htmlFor="register-name">Full Name</label>
          <input
            id="register-name"
            className="input"
            type="text"
            placeholder="Juan Dela Cruz"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            required
          />
        </div>

        <div className="field">
          <label htmlFor="register-program">
            CICS Program {accountType === "faculty" ? "(Optional)" : ""}
          </label>
          <select
            id="register-program"
            className="select"
            value={program}
            onChange={(e) => setProgram(e.target.value)}
            required={accountType === "student"}
          >
            <option value="">
              {accountType === "student"
                ? "Select your program"
                : "All CICS Programs (BSIT & BSIS)"}
            </option>
            {CICS_PROGRAMS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        {accountType === "faculty" && (
          <div className="form-grid">
            <div className="field">
              <label htmlFor="register-contact">Contact Number</label>
              <input
                id="register-contact"
                className="input"
                type="tel"
                placeholder="09XXXXXXXXX"
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="register-birthday">Birthday</label>
              <input
                id="register-birthday"
                className="input"
                type="date"
                value={birthday}
                onChange={(e) => setBirthday(e.target.value)}
                required
              />
            </div>

            <div className="field" style={{ gridColumn: "1 / -1" }}>
              <label htmlFor="register-rank">Academic Rank</label>
              <select
                id="register-rank"
                className="select"
                value={academicRank}
                onChange={(e) => setAcademicRank(e.target.value)}
                required
              >
                <option value="">Select academic rank</option>
                {ACADEMIC_RANKS.map((rank) => (
                  <option key={rank} value={rank}>
                    {rank}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="field">
          <label htmlFor="register-email">Email Address</label>
          <input
            id="register-email"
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
          <label htmlFor="register-password">Password</label>
          <div className="password-wrap">
            <input
              id="register-password"
              className="input"
              type={showPassword ? "text" : "password"}
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              minLength={8}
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
          <p className="field-hint">
            {password.length === 0
              ? "Must be at least 8 characters."
              : password.length < 8
              ? `${password.length}/8 characters entered`
              : "Minimum password length met."}
          </p>
        </div>

        <div className="auth-note">
          {accountType === "student" ? (
            <>
              <strong>Student Verification:</strong> Enter your ZPPSU Student ID and active email. A 6-digit OTP verification code will be sent on the next step to activate your BSIT/BSIS account.
            </>
          ) : (
            <>
              <strong>Faculty Reviewer Registration:</strong> Your faculty account signs in immediately for CICS Colloquium access. Paper Review Queue approval requires CICS Administrator authorization.
            </>
          )}
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading
            ? "Creating Account..."
            : accountType === "student"
            ? "Continue to Email Verification"
            : "Create Faculty Account"}
        </button>

        <div className="auth-footer">
          Already registered? <Link to="/login">Log In</Link>
        </div>
      </form>
    </div>
  );
}

export default Register;
