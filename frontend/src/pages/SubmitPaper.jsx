import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { CICS_PROGRAMS } from "../constants/academic";
import KeywordTagsInput from "../components/KeywordTagsInput";

function SubmitPaper() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [config, setConfig] = useState(null);
  const [formData, setFormData] = useState({
    title: "",
    author: user?.name || "",
    year: String(new Date().getFullYear()),
    course: user?.program || "BSIT",
    semester: "1st Semester",
    adviser: "",
    submissionType: "final",
    keywords: "",
    abstract: "",
  });

  const [paperFile, setPaperFile] = useState(null);
  const [approvalSheetFile, setApprovalSheetFile] = useState(null);

  const [aiResult, setAiResult] = useState(null);
  const [checkingAi, setCheckingAi] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    api
      .get("/settings/academic")
      .then((res) => {
        setConfig(res.data);
        if (res.data?.activeSemester) {
          setFormData((prev) => ({
            ...prev,
            semester: res.data.activeSemester,
          }));
        }
      })
      .catch(() => {});
  }, []);

  const runAiCheck = async () => {
    if (!formData.title.trim() && !formData.abstract.trim()) return;
    try {
      setCheckingAi(true);
      const res = await api.post("/papers/check-similarity", {
        title: formData.title,
        abstract: formData.abstract,
        keywords: formData.keywords,
        course: formData.course,
      });
      setAiResult(res.data);
    } catch (err) {
      console.error("Similarity check failed:", err);
    } finally {
      setCheckingAi(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!paperFile) {
      setError("Please attach your research paper PDF file.");
      return;
    }

    if (formData.submissionType === "final" && !approvalSheetFile) {
      setError(
        "Please attach your signed Approval Sheet to verify the study is defended and final."
      );
      return;
    }

    try {
      setSubmitting(true);
      const data = new FormData();
      Object.entries(formData).forEach(([k, v]) => data.append(k, v));
      data.append("file", paperFile);
      if (approvalSheetFile) {
        data.append("approvalSheet", approvalSheetFile);
      }

      const res = await api.post("/papers/submit", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setSuccess(
        res.data.message ||
          "Paper submitted for administrator or faculty approval."
      );
      setTimeout(() => navigate("/my-submissions"), 1400);
    } catch (err) {
      setError(
        err.response?.data?.message || "Submission failed. Please try again."
      );
      if (err.response?.data?.conflictPaper) {
        setAiResult((prev) => ({
          ...(prev || {}),
          duplicateCheck: {
            isDuplicate: true,
            conflictPaper: err.response.data.conflictPaper,
            reason: err.response.data.message,
          },
        }));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const programsList =
    Array.isArray(config?.programs) && config.programs.length > 0
      ? config.programs
          .filter((p) => p.active !== false)
          .map((p) => ({ value: p.code, label: `${p.code} — ${p.name}` }))
      : CICS_PROGRAMS;

  const semestersList =
    Array.isArray(config?.semesters) && config.semesters.length > 0
      ? config.semesters
      : ["1st Semester", "2nd Semester", "Summer"];

  const duplicate = aiResult?.duplicateCheck;
  const related = Array.isArray(aiResult?.relatedStudies)
    ? aiResult.relatedStudies
    : [];

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">CICS Research Submission</span>
          <h2>Submit Research Paper</h2>
          <p className="page-subtitle">
            Submit your defended CICS study with a signed Approval Sheet for administrator or authorized faculty approval.
          </p>
        </div>

        <Link to="/my-submissions" className="btn btn-secondary btn-sm">
          My Submissions
        </Link>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="alert alert-success" role="status">
          <span>{success}</span>
        </div>
      )}

      {duplicate?.isDuplicate && (
        <div className="alert alert-error" role="alert">
          <div>
            <strong>Possible Duplicate Detected</strong>
            <p style={{ margin: "4px 0 0" }}>
              {duplicate.reason}{" "}
              {duplicate.conflictPaper ? (
                <>
                  Existing study: <strong>{duplicate.conflictPaper.title}</strong> (
                  {duplicate.conflictPaper.author}, {duplicate.conflictPaper.year})
                </>
              ) : null}
            </p>
          </div>
        </div>
      )}

      <div className="profile-grid">
        <section className="panel">
          <form
            onSubmit={handleSubmit}
            style={{ display: "flex", flexDirection: "column", gap: 14 }}
          >
            <div className="field">
              <label htmlFor="sub-title">Research Title</label>
              <input
                id="sub-title"
                className="input"
                type="text"
                value={formData.title}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, title: e.target.value }))
                }
                onBlur={runAiCheck}
                placeholder="Enter full research title"
                required
              />
            </div>

            <div className="form-grid">
              <div className="field">
                <label htmlFor="sub-author">Author(s)</label>
                <input
                  id="sub-author"
                  className="input"
                  type="text"
                  value={formData.author}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, author: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="sub-adviser">Research Adviser</label>
                <input
                  id="sub-adviser"
                  className="input"
                  type="text"
                  value={formData.adviser}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, adviser: e.target.value }))
                  }
                />
              </div>

              <div className="field">
                <label htmlFor="sub-program">CICS Program</label>
                <select
                  id="sub-program"
                  className="select"
                  value={formData.course}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, course: e.target.value }))
                  }
                  required
                >
                  {programsList.map((prog) => (
                    <option key={prog.value} value={prog.value}>
                      {prog.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="sub-year">Publication Year</label>
                <input
                  id="sub-year"
                  className="input"
                  type="number"
                  min="2000"
                  max={new Date().getFullYear() + 1}
                  value={formData.year}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, year: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="sub-semester">Semester</label>
                <select
                  id="sub-semester"
                  className="select"
                  value={formData.semester}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, semester: e.target.value }))
                  }
                >
                  {semestersList.map((sem) => (
                    <option key={sem} value={sem}>
                      {sem}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="sub-stage">Submission Stage</label>
                <select
                  id="sub-stage"
                  className="select"
                  value={formData.submissionType}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      submissionType: e.target.value,
                    }))
                  }
                >
                  <option value="final">Final / Defended (Approval Sheet Required)</option>
                  <option value="proposal">Proposal (For Faculty / Admin Review)</option>
                </select>
              </div>
            </div>

            <KeywordTagsInput
              id="sub-keywords"
              label="Keywords"
              value={formData.keywords}
              onChange={(nextKeywords) =>
                setFormData((p) => ({ ...p, keywords: nextKeywords }))
              }
            />

            <div className="field">
              <label htmlFor="sub-abstract">Abstract</label>
              <textarea
                id="sub-abstract"
                className="textarea"
                rows={5}
                value={formData.abstract}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, abstract: e.target.value }))
                }
                onBlur={runAiCheck}
                placeholder="Paste your research abstract..."
                required
              />
            </div>

            <div className="form-grid">
              <div className="field">
                <label htmlFor="sub-pdf">Research Paper (PDF, max 20MB)</label>
                <input
                  id="sub-pdf"
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => setPaperFile(e.target.files?.[0] || null)}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="sub-approval">
                  Signed Approval Sheet{" "}
                  {formData.submissionType === "final" ? "(Required)" : "(Optional)"}
                </label>
                <input
                  id="sub-approval"
                  type="file"
                  accept="application/pdf,image/png,image/jpeg,image/webp"
                  onChange={(e) =>
                    setApprovalSheetFile(e.target.files?.[0] || null)
                  }
                  required={formData.submissionType === "final"}
                />
                <p className="field-hint">PDF, JPG, PNG, or WEBP.</p>
              </div>
            </div>

            <div className="form-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting || duplicate?.isDuplicate}
              >
                {submitting ? "Submitting..." : "Submit for Approval"}
              </button>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={runAiCheck}
                disabled={checkingAi}
              >
                {checkingAi
                  ? "Analyzing..."
                  : "Check AI Related Studies"}
              </button>
            </div>
          </form>
        </section>

        <section className="panel" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="panel-header" style={{ marginBottom: 0 }}>
            <div>
              <h3>AI Related Studies Check</h3>
              <p>
                Automatically detects existing studies and related CICS research based on your title, abstract, and keywords.
              </p>
            </div>
          </div>

          {!aiResult ? (
            <p className="field-hint">
              Enter your title and abstract, then click &ldquo;Check AI Related Studies&rdquo; to inspect similar archived papers.
            </p>
          ) : related.length === 0 ? (
            <p className="field-hint">
              No closely related archived studies found yet.
            </p>
          ) : (
            <div className="inbox-list">
              {related.map((item) => (
                <Link
                  key={item._id}
                  to={`/papers/${item._id}`}
                  className="inbox-item"
                  style={{ paddingLeft: 4, paddingRight: 4 }}
                >
                  <div className="inbox-item-body">
                    <div className="inbox-item-top">
                      <strong style={{ fontSize: "0.9rem" }}>{item.title}</strong>
                      <span className="badge badge-maroon">
                        {item.similarityScore}% match
                      </span>
                    </div>
                    <p className="inbox-item-preview">
                      {item.author} · {item.course} · {item.year}
                    </p>
                    {Array.isArray(item.matchedTopics) &&
                      item.matchedTopics.length > 0 && (
                        <small className="field-hint">
                          Topics: {item.matchedTopics.join(", ")}
                        </small>
                      )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default SubmitPaper;
