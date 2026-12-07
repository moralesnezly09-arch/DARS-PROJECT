import { CloseIcon } from "./Icons";

function ColloquiumEvalModal({
  evalTarget,
  useRubric,
  setUseRubric,
  techScore,
  setTechScore,
  methodScore,
  setMethodScore,
  presentScore,
  setPresentScore,
  rubricTotal,
  score,
  setScore,
  recommendation,
  setRecommendation,
  comments,
  setComments,
  saving,
  error,
  onSubmit,
  onClose,
}) {
  if (!evalTarget) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-dialog">
        <div className="modal-head">
          <h3>Evaluate Colloquium Study</h3>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close evaluation dialog"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <form className="modal-body" onSubmit={onSubmit}>
          <p style={{ margin: "0 0 12px", fontWeight: 600 }}>
            {evalTarget.entry?.paper?.title || "Research Paper"}
          </p>

          {error && (
            <div className="alert alert-error" role="alert">
              <span>{error}</span>
            </div>
          )}

          <div className="tabs-bar" style={{ marginBottom: 14 }}>
            <button
              type="button"
              className={`tab-btn ${useRubric ? "is-active" : ""}`}
              onClick={() => setUseRubric(true)}
            >
              Criteria Rubric ({rubricTotal}/100)
            </button>
            <button
              type="button"
              className={`tab-btn ${!useRubric ? "is-active" : ""}`}
              onClick={() => setUseRubric(false)}
            >
              Direct Score
            </button>
          </div>

          {useRubric ? (
            <div className="form-grid" style={{ marginBottom: 14 }}>
              <div className="field">
                <label htmlFor="eval-tech">System &amp; Technical Quality (/40)</label>
                <input
                  id="eval-tech"
                  className="input"
                  type="number"
                  min="0"
                  max="40"
                  value={techScore}
                  onChange={(e) => setTechScore(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="eval-method">Methodology &amp; Paper (/35)</label>
                <input
                  id="eval-method"
                  className="input"
                  type="number"
                  min="0"
                  max="35"
                  value={methodScore}
                  onChange={(e) => setMethodScore(e.target.value)}
                />
              </div>
              <div className="field form-span-2">
                <label htmlFor="eval-present">Presentation &amp; Defense (/25)</label>
                <input
                  id="eval-present"
                  className="input"
                  type="number"
                  min="0"
                  max="25"
                  value={presentScore}
                  onChange={(e) => setPresentScore(e.target.value)}
                />
              </div>
            </div>
          ) : (
            <div className="field" style={{ marginBottom: 14 }}>
              <label htmlFor="eval-score">Total Score (0–100)</label>
              <input
                id="eval-score"
                className="input"
                type="number"
                min="0"
                max="100"
                value={score}
                onChange={(e) => setScore(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-grid">
            <div className="field form-span-2">
              <label htmlFor="eval-rec">Recommendation</label>
              <select
                id="eval-rec"
                className="select"
                value={recommendation}
                onChange={(e) => setRecommendation(e.target.value)}
              >
                <option value="approve">Approve</option>
                <option value="revise">For Revision</option>
                <option value="decline">Decline</option>
              </select>
            </div>

            <div className="field form-span-2">
              <label htmlFor="eval-comments">Panel Comments</label>
              <textarea
                id="eval-comments"
                className="textarea"
                rows={4}
                placeholder="Methodology feedback, system demonstration notes, and recommendations..."
                value={comments}
                onChange={(e) => setComments(e.target.value)}
              />
            </div>
          </div>

          <div className="form-actions" style={{ marginTop: 18 }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : `Submit Score (${useRubric ? rubricTotal : score}/100)`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ColloquiumEvalModal;
