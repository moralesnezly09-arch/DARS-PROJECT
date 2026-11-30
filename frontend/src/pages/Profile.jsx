
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "https://dars-backend-yooh.onrender.com";

function Profile() {
  const { user, updateUser } = useAuth();
  const isStudent = user.role === "student";

  const [formData, setFormData] = useState({
    name: "",
    year: "",
    program: "",
  });

  const [photoFile, setPhotoFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get("/users/profile");

        setFormData({
          name: response.data.name || "",
          year: response.data.year || "",
          program: response.data.program || "",
        });
      } catch (err) {
        setError("Failed to load your profile.");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    setPhotoFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");
    setSaving(true);

    try {
      const data = new FormData();

      data.append("name", formData.name);

      // Year and Program are only for students.
      if (isStudent) {
        data.append("year", formData.year);
        data.append("program", formData.program);
      }

      if (photoFile) {
        data.append("profilePicture", photoFile);
      }

      const response = await api.put("/users/profile", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      updateUser(response.data.user);

      setMessage("Profile updated.");
      setPhotoFile(null);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Update failed. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="page hint-text">Loading your profile...</p>;
  }

  const avatarSrc =
    previewUrl ||
    (user.profilePicture
      ? user.profilePicture.startsWith("http")
        ? user.profilePicture
        : `${API_BASE_URL.replace(/\/$/, "")}/${user.profilePicture.replace(
            /^\//,
            ""
          )}`
      : null);

  return (
    <div className="page">
      <div className="page-heading">
        <span className="eyebrow-plain">Account</span>
        <h2>My Profile</h2>

        <p className="page-subtitle">
          {isStudent
            ? "Update your name, photo, year, and program."
            : "Update your name and photo."}
        </p>
      </div>

      <section className="panel profile-panel">
        {message && (
          <p className="success-message">{message}</p>
        )}

        {error && (
          <p className="error-message">{error}</p>
        )}

        <form onSubmit={handleSubmit} className="upload-form">
          <div className="profile-photo-row">
            <div className="profile-avatar-preview">
              {avatarSrc ? (
                <img src={avatarSrc} alt="Profile" />
              ) : (
                <span>
                  {formData.name.charAt(0).toUpperCase() || "?"}
                </span>
              )}
            </div>

            <div>
              <label>Profile picture</label>

              <input
                type="file"
                accept="image/png, image/jpeg, image/webp"
                onChange={handlePhotoChange}
              />

              <p className="field-hint">
                JPG, PNG, or WEBP. Max 5MB.
              </p>
            </div>
          </div>

          <div className="form-grid">
            <div>
              <label>Full Name</label>

              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            {isStudent && (
              <>
                <div>
                  <label>Year</label>

                  <input
                    type="text"
                    name="year"
                    value={formData.year}
                    onChange={handleChange}
                    placeholder="e.g. 3rd Year"
                  />
                </div>

                <div>
                  <label>Program</label>

                  <input
                    type="text"
                    name="program"
                    value={formData.program}
                    onChange={handleChange}
                    placeholder="e.g. BSIT"
                  />
                </div>
              </>
            )}
          </div>

          <div className="form-actions">
            <button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save changes"}
            </button>

            <Link
              to={isStudent ? "/" : "/admin"}
              className="button-secondary"
            >
              Cancel
            </Link>
          </div>
        </form>
      </section>
    </div>
  );
}

export default Profile;