import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { getAssetUrl } from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { CICS_PROGRAMS } from "../constants/academic";
import { EditIcon, LogoutIcon, MoonIcon, SunIcon } from "../components/Icons";

function Profile() {
  const { user, updateUser, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const isStudent = user?.role === "student";
  const isFaculty = user?.role === "faculty";
  const isAdmin = user?.role === "admin";

  const [profileInfo, setProfileInfo] = useState(user);
  const [formData, setFormData] = useState({
    name: "",
    year: "",
    program: "",
    contactNumber: "",
    academicRank: "",
    birthday: "",
  });

  // Dynamic Academic Configuration (Admin only)
  const [academicForm, setAcademicForm] = useState({
    collegeCode: "CICS",
    collegeName: "College of Information and Computing Sciences",
    activeAcademicYear: "2025-2026",
    activeSemester: "1st Semester",
    semestersText: "1st Semester, 2nd Semester, Summer",
    programsText:
      "BSIT|Bachelor of Science in Information Technology\nBSIS|Bachelor of Science in Information Systems",
  });
  const [savingAcademic, setSavingAcademic] = useState(false);
  const [academicMessage, setAcademicMessage] = useState("");
  const [academicError, setAcademicError] = useState("");

  const [photoFile, setPhotoFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [pwForm, setPwForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMessage, setPwMessage] = useState("");
  const [pwError, setPwError] = useState("");

  const [notifyNewPapers, setNotifyNewPapers] = useState(() => {
    const saved = localStorage.getItem("pref_notify_papers");
    return saved === null ? true : saved === "true";
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get("/users/profile");
        setProfileInfo(response.data);
        setFormData({
          name: response.data.name || "",
          year: response.data.year || "",
          program: response.data.program || "",
          contactNumber: response.data.contactNumber || "",
          academicRank: response.data.academicRank || "",
          birthday: response.data.birthday || "",
        });
        if (user?.role === "admin") {
          const cfgRes = await api.get("/settings/academic").catch(() => null);
          if (cfgRes?.data) {
            setAcademicForm({
              collegeCode: cfgRes.data.collegeCode || "CICS",
              collegeName:
                cfgRes.data.collegeName ||
                "College of Information and Computing Sciences",
              activeAcademicYear: cfgRes.data.activeAcademicYear || "2025-2026",
              activeSemester: cfgRes.data.activeSemester || "1st Semester",
              semestersText: (cfgRes.data.semesters || []).join(", "),
              programsText: (cfgRes.data.programs || [])
                .map((p) => `${p.code}|${p.name}`)
                .join("\n"),
            });
          }
        }
      } catch (err) {
        setError("Failed to load your profile.");
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPhotoFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleProfileSave = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);

    try {
      const data = new FormData();
      data.append("name", formData.name);
      if (isStudent) {
        data.append("year", formData.year);
        data.append("program", formData.program);
      }
      if (isFaculty) {
        data.append("contactNumber", formData.contactNumber);
        data.append("academicRank", formData.academicRank);
        data.append("birthday", formData.birthday);
      }
      if (photoFile) {
        data.append("profilePicture", photoFile);
      }

      const response = await api.put("/users/profile", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      updateUser(response.data.user);
      setProfileInfo((prev) => ({ ...prev, ...response.data.user }));
      setMessage("Profile updated successfully.");
      setPhotoFile(null);
    } catch (err) {
      setError(
        err.response?.data?.message || "Update failed. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (event) => {
    event.preventDefault();
    setPwError("");
    setPwMessage("");

    if (pwForm.newPassword.length < 8) {
      setPwError("New password must be at least 8 characters long.");
      return;
    }

    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwError("New passwords do not match.");
      return;
    }

    try {
      setPwSaving(true);
      const response = await api.put("/users/change-password", {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwMessage(response.data.message || "Password updated successfully.");
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      setPwError(
        err.response?.data?.message || "Unable to update password."
      );
    } finally {
      setPwSaving(false);
    }
  };

  const handleSaveAcademicConfig = async (event) => {
    event.preventDefault();
    setAcademicError("");
    setAcademicMessage("");
    setSavingAcademic(true);

    try {
      const semesters = academicForm.semestersText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const programs = academicForm.programsText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [code, ...nameParts] = line.split("|");
          return {
            code: (code || "").trim().toUpperCase(),
            name: (nameParts.join("|") || code || "").trim(),
            active: true,
          };
        })
        .filter((p) => p.code);

      const res = await api.put("/settings/academic", {
        collegeCode: academicForm.collegeCode,
        collegeName: academicForm.collegeName,
        activeAcademicYear: academicForm.activeAcademicYear,
        activeSemester: academicForm.activeSemester,
        semesters,
        programs,
      });

      setAcademicMessage(
        res.data?.message || "Academic configuration updated."
      );
    } catch (err) {
      setAcademicError(
        err.response?.data?.message || "Unable to update academic settings."
      );
    } finally {
      setSavingAcademic(false);
    }
  };

  const togglePaperAlerts = () => {
    const next = !notifyNewPapers;
    setNotifyNewPapers(next);
    localStorage.setItem("pref_notify_papers", String(next));
  };

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  if (loading) {
    return (
      <div className="panel">
        <p className="field-hint">Loading profile and settings...</p>
      </div>
    );
  }

  const avatarSrc =
    previewUrl || getAssetUrl(profileInfo?.profilePicture || user?.profilePicture);

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">Account & Preferences</span>
          <h2>
            {isStudent
              ? "Profile & Settings"
              : isFaculty
              ? "Faculty Profile & Settings"
              : "Admin Settings"}
          </h2>
          <p className="page-subtitle">
            Manage your account information, password, and display preferences.
          </p>
        </div>
      </div>

      <div className="profile-grid">
        <section className="panel">
          <div className="panel-header profile-card-head">
            <div style={{ minWidth: 0, flex: 1 }}>
              <h3>Profile Information</h3>
              <p>Update your personal details and avatar photo.</p>
            </div>
            <span className="badge badge-maroon" style={{ flexShrink: 0 }}>
              {isStudent
                ? "Student"
                : isFaculty
                ? "Faculty"
                : "Administrator"}
            </span>
          </div>

          {message && (
            <div className="alert alert-success" style={{ marginBottom: 14 }}>
              <span>{message}</span>
            </div>
          )}

          {error && (
            <div className="alert alert-error" style={{ marginBottom: 14 }}>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleProfileSave}>
            <div className="profile-avatar-row">
              <div className="profile-avatar-lg">
                {avatarSrc ? (
                  <img src={avatarSrc} alt="Profile" />
                ) : (
                  <span>
                    {(formData.name || "U").charAt(0).toUpperCase()}
                  </span>
                )}
              </div>

              <div className="profile-photo-meta">
                <span className="profile-photo-label">Profile Photo</span>
                <div className="profile-photo-actions">
                  <label htmlFor="profile-photo" className="btn btn-secondary btn-sm">
                    <EditIcon size={14} />
                    <span>{photoFile ? "Change File" : "Change Photo"}</span>
                  </label>
                  <input
                    id="profile-photo"
                    type="file"
                    accept="image/png, image/jpeg, image/webp"
                    className="sr-only-input"
                    onChange={handlePhotoChange}
                  />
                  {photoFile && (
                    <span className="profile-photo-filename" title={photoFile.name}>
                      {photoFile.name}
                    </span>
                  )}
                </div>
                <p className="field-hint">JPG, PNG, or WEBP (Max 5MB).</p>
              </div>
            </div>

            <div className="form-grid">
              <div className="field">
                <label htmlFor="profile-name">Full Name</label>
                <input
                  id="profile-name"
                  className="input"
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, name: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="field">
                <label>Email Address</label>
                <input
                  className="input"
                  type="email"
                  value={profileInfo?.email || user?.email || ""}
                  disabled
                />
              </div>

              {isStudent && (
                <>
                  <div className="field">
                    <label>Student ID</label>
                    <input
                      className="input"
                      type="text"
                      value={profileInfo?.studentId || user?.studentId || "—"}
                      disabled
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="profile-year">Year Level</label>
                    <input
                      id="profile-year"
                      className="input"
                      type="text"
                      placeholder="e.g. 4th Year"
                      value={formData.year}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, year: e.target.value }))
                      }
                    />
                  </div>

                  <div className="field" style={{ gridColumn: "1 / -1" }}>
                    <label htmlFor="profile-program">CICS Program</label>
                    <select
                      id="profile-program"
                      className="select"
                      value={formData.program}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          program: e.target.value,
                        }))
                      }
                      required
                    >
                      <option value="">Select your program</option>
                      {formData.program &&
                        !CICS_PROGRAMS.some((p) => p.value === formData.program) && (
                          <option value={formData.program}>
                            Legacy: {formData.program}
                          </option>
                        )}
                      {CICS_PROGRAMS.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {isFaculty && (
                <>
                  <div className="field">
                    <label htmlFor="profile-contact">Contact Number</label>
                    <input
                      id="profile-contact"
                      className="input"
                      type="tel"
                      value={formData.contactNumber}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          contactNumber: e.target.value,
                        }))
                      }
                      placeholder="0917-000-0000"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="profile-rank">Academic Rank</label>
                    <input
                      id="profile-rank"
                      className="input"
                      type="text"
                      value={formData.academicRank}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          academicRank: e.target.value,
                        }))
                      }
                      placeholder="e.g. Assistant Professor I"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="profile-bday">Birthday</label>
                    <input
                      id="profile-bday"
                      className="input"
                      type="date"
                      value={formData.birthday}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          birthday: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="field">
                    <label>Reviewer Authorization</label>
                    <input
                      className="input"
                      value={
                        profileInfo?.isAuthorizedReviewer
                          ? "Authorized Paper & Colloquium Reviewer"
                          : "Colloquium Panelist"
                      }
                      disabled
                    />
                  </div>
                </>
              )}
            </div>

            <div className="form-actions" style={{ marginTop: 16 }}>
              <button
                type="submit"
                className="btn btn-primary profile-submit-btn"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Profile Changes"}
              </button>
            </div>
          </form>
        </section>

        <div className="page-stack">
          <section className="panel">
            <div className="panel-header">
              <div>
                <h3>Security & Password</h3>
                <p>Update your account password (minimum 8 characters).</p>
              </div>
            </div>

            {pwMessage && (
              <div className="alert alert-success" style={{ marginBottom: 12 }}>
                <span>{pwMessage}</span>
              </div>
            )}

            {pwError && (
              <div className="alert alert-error" style={{ marginBottom: 12 }}>
                <span>{pwError}</span>
              </div>
            )}

            <form
              onSubmit={handlePasswordChange}
              style={{ display: "flex", flexDirection: "column", gap: 12 }}
            >
              <div className="field">
                <label htmlFor="current-password">Current Password</label>
                <input
                  id="current-password"
                  className="input"
                  type="password"
                  value={pwForm.currentPassword}
                  onChange={(e) =>
                    setPwForm((prev) => ({
                      ...prev,
                      currentPassword: e.target.value,
                    }))
                  }
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="new-password">New Password</label>
                <input
                  id="new-password"
                  className="input"
                  type="password"
                  minLength={8}
                  value={pwForm.newPassword}
                  onChange={(e) =>
                    setPwForm((prev) => ({
                      ...prev,
                      newPassword: e.target.value,
                    }))
                  }
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="confirm-password">Confirm New Password</label>
                <input
                  id="confirm-password"
                  className="input"
                  type="password"
                  minLength={8}
                  value={pwForm.confirmPassword}
                  onChange={(e) =>
                    setPwForm((prev) => ({
                      ...prev,
                      confirmPassword: e.target.value,
                    }))
                  }
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-secondary profile-submit-btn"
                disabled={pwSaving}
              >
                {pwSaving ? "Updating..." : "Change Password"}
              </button>
            </form>
          </section>

          <section className="panel" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="panel-header" style={{ marginBottom: 0 }}>
              <div>
                <h3>Preferences</h3>
                <p>Customize appearance and alert behavior.</p>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <div>
                <strong style={{ display: "block", fontSize: "0.9rem" }}>
                  Interface Theme
                </strong>
                <span className="field-hint">
                  Currently using {theme === "dark" ? "Dark" : "Light"} mode
                </span>
              </div>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={toggleTheme}
              >
                {theme === "dark" ? <SunIcon size={16} /> : <MoonIcon size={16} />}
                <span>{theme === "dark" ? "Light" : "Dark"}</span>
              </button>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                paddingTop: 12,
                borderTop: "1px solid var(--border)",
              }}
            >
              <div>
                <strong style={{ display: "block", fontSize: "0.9rem" }}>
                  Archive Notifications
                </strong>
                <span className="field-hint">
                  Show alerts for new papers and messages
                </span>
              </div>

              <button
                type="button"
                className={`btn btn-sm ${
                  notifyNewPapers ? "btn-primary" : "btn-secondary"
                }`}
                onClick={togglePaperAlerts}
              >
                {notifyNewPapers ? "Enabled" : "Muted"}
              </button>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                paddingTop: 12,
                borderTop: "1px solid var(--border)",
              }}
            >
              <div>
                <strong style={{ display: "block", fontSize: "0.9rem" }}>
                  Account Session
                </strong>
                <span className="field-hint">
                  Sign out of DARS on this device
                </span>
              </div>

              <button
                type="button"
                className="btn btn-danger-outline btn-sm"
                onClick={handleLogout}
              >
                <LogoutIcon size={15} />
                <span>Log Out</span>
              </button>
            </div>
          </section>

          {isAdmin && (
            <section className="panel">
              <div className="panel-header">
                <div>
                  <h3>Dynamic College, Programs & Semesters</h3>
                  <p>
                    Configure department metadata, offered programs, and academic terms for reports.
                  </p>
                </div>
              </div>

              {academicMessage && (
                <div className="alert alert-success" style={{ marginBottom: 12 }}>
                  <span>{academicMessage}</span>
                </div>
              )}
              {academicError && (
                <div className="alert alert-error" style={{ marginBottom: 12 }}>
                  <span>{academicError}</span>
                </div>
              )}

              <form
                onSubmit={handleSaveAcademicConfig}
                style={{ display: "flex", flexDirection: "column", gap: 12 }}
              >
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="cfg-college-code">College Code</label>
                    <input
                      id="cfg-college-code"
                      className="input"
                      value={academicForm.collegeCode}
                      onChange={(e) =>
                        setAcademicForm((prev) => ({
                          ...prev,
                          collegeCode: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="cfg-ay">Active Academic Year</label>
                    <input
                      id="cfg-ay"
                      className="input"
                      value={academicForm.activeAcademicYear}
                      onChange={(e) =>
                        setAcademicForm((prev) => ({
                          ...prev,
                          activeAcademicYear: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="field form-span-2">
                    <label htmlFor="cfg-college-name">College / Department Name</label>
                    <input
                      id="cfg-college-name"
                      className="input"
                      value={academicForm.collegeName}
                      onChange={(e) =>
                        setAcademicForm((prev) => ({
                          ...prev,
                          collegeName: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="cfg-active-sem">Active Semester</label>
                    <input
                      id="cfg-active-sem"
                      className="input"
                      value={academicForm.activeSemester}
                      onChange={(e) =>
                        setAcademicForm((prev) => ({
                          ...prev,
                          activeSemester: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="cfg-semesters">Semesters (comma-separated)</label>
                    <input
                      id="cfg-semesters"
                      className="input"
                      value={academicForm.semestersText}
                      onChange={(e) =>
                        setAcademicForm((prev) => ({
                          ...prev,
                          semestersText: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="field form-span-2">
                    <label htmlFor="cfg-programs">
                      Programs (one per line: CODE|Program Name)
                    </label>
                    <textarea
                      id="cfg-programs"
                      className="textarea"
                      rows={3}
                      value={academicForm.programsText}
                      onChange={(e) =>
                        setAcademicForm((prev) => ({
                          ...prev,
                          programsText: e.target.value,
                        }))
                      }
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={savingAcademic}
                >
                  {savingAcademic ? "Saving..." : "Save Academic Configuration"}
                </button>
              </form>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

export default Profile;
