import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

const initialForm = {
  title: "",
  author: "",
  year: "",
  course: "",
  adviser: "",
  abstract: "",
  keywords: "",
};

function Upload() {
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState({ type: "", message: "" });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((currentForm) => ({ ...currentForm, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus({ type: "", message: "" });

    if (!file) {
      setStatus({ type: "error", message: "Please select a PDF file." });
      return;
    }

    const data = new FormData();
    Object.entries(form).forEach(([key, value]) => data.append(key, value));
    data.append("file", file);

    setSubmitting(true);
    try {
      await api.post("/papers", data);
      setStatus({
        type: "success",
        message: "Paper submitted for approval.",
      });
      setForm(initialForm);
      setFile(null);
      event.target.reset();
    } catch (error) {
      setStatus({
        type: "error",
        message: error.response?.data?.message || "Upload failed. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page">
      <h2>Upload Research Paper</h2>
      <form onSubmit={handleSubmit} encType="multipart/form-data">
        <label>
          Title
          <input name="title" value={form.title} onChange={handleChange} required />
        </label>
        <label>
          Author
          <input name="author" value={form.author} onChange={handleChange} required />
        </label>
        <label>
          Year
          <input
            name="year"
            type="number"
            value={form.year}
            onChange={handleChange}
            required
          />
        </label>
        <label>
          Course
          <input name="course" value={form.course} onChange={handleChange} required />
        </label>
        <label>
          Adviser
          <input name="adviser" value={form.adviser} onChange={handleChange} />
        </label>
        <label>
          Keywords
          <input
            name="keywords"
            placeholder="AI, education"
            value={form.keywords}
            onChange={handleChange}
          />
        </label>
        <label>
          Abstract
          <textarea
            name="abstract"
            value={form.abstract}
            onChange={handleChange}
            rows="6"
            required
          />
        </label>
        <label>
          PDF file
          <input
            type="file"
            accept="application/pdf"
            onChange={(event) => setFile(event.target.files[0] || null)}
            required
          />
        </label>

        {status.message && (
          <p className={status.type === "error" ? "error-message" : "success-message"}>
            {status.message}
          </p>
        )}

        <button type="submit" disabled={submitting}>
          {submitting ? "Uploading..." : "Submit Paper"}
        </button>
        <button type="button" onClick={() => navigate("/")}>
          Cancel
        </button>
      </form>
    </div>
  );
}

export default Upload;
