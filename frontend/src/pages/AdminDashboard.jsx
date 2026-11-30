
import { useEffect, useState } from "react";
import api from "../api/axios";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "https://dars-backend-yooh.onrender.com";

const emptyForm = {
  title: "",
  author: "",
  year: "",
  course: "",
  adviser: "",
  abstract: "",
  keywords: "",
};

function AdminDashboard() {
  const [papers, setPapers] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const [formMessage, setFormMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchPapers = async () => {
    setLoadingList(true);
    setListError("");

    try {
      const response = await api.get("/papers/admin/all");
      setPapers(response.data);
    } catch (err) {
      setListError("Failed to load the archive.");
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    fetchPapers();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  // Populates the form with an existing paper's data and switches to Edit mode.
  const startEditing = (paper) => {
    setEditingId(paper._id);

    setFormData({
      title: paper.title,
      author: paper.author,
      year: paper.year,
      course: paper.course,
      adviser: paper.adviser || "",
      abstract: paper.abstract,
      keywords: paper.keywords.join(", "),
    });

    setFile(null);
    setFormMessage("");
    setFormError("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setFormData(emptyForm);
    setFile(null);
    setFormError("");
    setFormMessage("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setFormMessage("");

    if (!editingId && !file) {
      setFormError("Please attach a PDF file.");
      return;
    }

    setSubmitting(true);

    try {
      const data = new FormData();

      Object.entries(formData).forEach(([key, value]) => {
        data.append(key, value);
      });

      if (file) {
        data.append("file", file);
      }

      if (editingId) {
        await api.put(`/papers/${editingId}`, data, {
          headers: { "Content-Type": "multipart/form-data" },
        });

        setFormMessage("Paper updated.");
      } else {
        await api.post("/papers", data, {
          headers: { "Content-Type": "multipart/form-data" },
        });

        setFormMessage("Paper added to the archive.");
      }

      cancelEditing();
      fetchPapers();
    } catch (err) {
      setFormError(
        err.response?.data?.message ||
          "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (paperId, title) => {
    if (
      !window.confirm(
        `Remove "${title}" from the archive? This cannot be undone.`
      )
    ) {
      return;
    }

    try {
      await api.delete(`/papers/${paperId}`);

      setPapers((prev) => prev.filter((p) => p._id !== paperId));

      if (editingId === paperId) {
        cancelEditing();
      }
    } catch (err) {
      alert("Failed to delete paper.");
    }
  };

  const getDocumentUrl = (filePath) => {
    if (!filePath) return "";

    if (filePath.startsWith("http")) {
      return filePath;
    }

    return `${API_BASE_URL.replace(/\/$/, "")}/${filePath.replace(
      /^\//,
      ""
    )}`;
  };

  return (
    <div className="page">
      <div className="page-heading">
        <span className="eyebrow-plain">Administration</span>
        <h2>Manage the Archive</h2>
        <p className="page-subtitle">
          Add, edit, and oversee what's currently searchable.
        </p>
      </div>

      <section className="panel">
        <h3>{editingId ? "Edit paper" : "Add a paper"}</h3>

        {formMessage && (
          <p className="success-message">{formMessage}</p>
        )}

        {formError && (
          <p className="error-message">{formError}</p>
        )}

        <form className="upload-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <div>
              <label>Title</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label>Author(s)</label>
              <input
                type="text"
                name="author"
                value={formData.author}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label>Year</label>
              <input
                type="number"
                name="year"
                value={formData.year}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label>Course / Program</label>
              <input
                type="text"
                name="course"
                value={formData.course}
                onChange={handleChange}
                required
                placeholder="e.g. BSIT"
              />
            </div>

            <div>
              <label>Adviser</label>
              <input
                type="text"
                name="adviser"
                value={formData.adviser}
                onChange={handleChange}
              />
            </div>

            <div>
              <label>
                PDF file{" "}
                {editingId && (
                  <span className="field-hint">
                    (leave empty to keep current file)
                  </span>
                )}
              </label>

              <input
                type="file"
                accept="application/pdf"
                onChange={handleFileChange}
                required={!editingId}
              />
            </div>
          </div>

          <label>Abstract</label>
          <textarea
            name="abstract"
            rows={4}
            value={formData.abstract}
            onChange={handleChange}
            required
          />

          <label>Keywords (comma-separated)</label>
          <input
            type="text"
            name="keywords"
            value={formData.keywords}
            onChange={handleChange}
            placeholder="e.g. artificial intelligence, education, capstone"
          />

          <div className="form-actions">
            <button type="submit" disabled={submitting}>
              {submitting
                ? "Saving..."
                : editingId
                  ? "Save changes"
                  : "Add to archive"}
            </button>

            {editingId && (
              <button
                type="button"
                className="button-secondary"
                onClick={cancelEditing}
              >
                Cancel edit
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="panel">
        <h3>All papers ({papers.length})</h3>

        {loadingList && <p>Loading...</p>}

        {listError && (
          <p className="error-message">{listError}</p>
        )}

        {!loadingList && papers.length === 0 && (
          <p>The archive is empty. Add the first paper above.</p>
        )}

        {papers.length > 0 && (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Author</th>
                <th>Year</th>
                <th>Course</th>
                <th></th>
              </tr>
            </thead>

            <tbody>
              {papers.map((paper) => (
                <tr
                  key={paper._id}
                  className={
                    editingId === paper._id ? "row-editing" : ""
                  }
                >
                  <td>{paper.title}</td>
                  <td>{paper.author}</td>
                  <td>{paper.year}</td>
                  <td>{paper.course}</td>

                  <td className="admin-table-actions">
                    <a
                      href={getDocumentUrl(paper.filePath)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      View
                    </a>

                    <button
                      className="link-edit"
                      onClick={() => startEditing(paper)}
                    >
                      Edit
                    </button>

                    <button
                      className="link-danger"
                      onClick={() =>
                        handleDelete(paper._id, paper.title)
                      }
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

export default AdminDashboard;