import { CloseIcon } from "./Icons";

function ColloquiumEventModal({
  open,
  editingId,
  form,
  setForm,
  semesters,
  facultyList,
  paperOptions,
  selectedPaperId,
  setSelectedPaperId,
  presenterName,
  setPresenterName,
  scheduleSlot,
  setScheduleSlot,
  onToggleReviewer,
  onAddEntry,
  onSubmit,
  onClose,
  saving,
  error,
}) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-dialog" style={{ maxWidth: 680 }}>
        <div className="modal-head">
          <h3>
            {editingId ? "Edit Colloquium Event" : "Create Colloquium Event"}
          </h3>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <form className="modal-body" onSubmit={onSubmit}>
          {error && (
            <div className="alert alert-error" role="alert">
              <span>{error}</span>
            </div>
          )}

          <div className="form-grid">
            <div className="field form-span-2">
              <label htmlFor="ev-title">Colloquium Title</label>
              <input
                id="ev-title"
                className="input"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="CICS Annual Student Research Colloquium 2026"
                required
              />
            </div>

            <div className="field form-span-2">
              <label htmlFor="ev-theme">Theme</label>
              <input
                id="ev-theme"
                className="input"
                value={form.theme}
                onChange={(e) => setForm({ ...form, theme: e.target.value })}
                placeholder="Innovating Computing Solutions for Community Resilience"
              />
            </div>

            <div className="field">
              <label htmlFor="ev-date">Event Date</label>
              <input
                id="ev-date"
                className="input"
                type="date"
                value={form.eventDate}
                onChange={(e) =>
                  setForm({ ...form, eventDate: e.target.value })
                }
                required
              />
            </div>

            <div className="field">
              <label htmlFor="ev-time">Event Time (Start – End)</label>
              <input
                id="ev-time"
                className="input"
                value={form.eventTime}
                onChange={(e) =>
                  setForm({ ...form, eventTime: e.target.value })
                }
                placeholder="e.g. 8:00 AM – 5:00 PM"
              />
            </div>

            <div className="field">
              <label htmlFor="ev-modality">Event Modality</label>
              <select
                id="ev-modality"
                className="select"
                value={form.modality}
                onChange={(e) =>
                  setForm({ ...form, modality: e.target.value })
                }
              >
                <option value="onsite">On-Site (In-Person)</option>
                <option value="online">Online / Virtual</option>
                <option value="hybrid">Hybrid (On-Site &amp; Online)</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="ev-venue">Venue / Room</label>
              <input
                id="ev-venue"
                className="input"
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
                placeholder="CICS Audio-Visual Room, Bldg. 2"
              />
            </div>

            {(form.modality === "online" || form.modality === "hybrid") && (
              <div className="field form-span-2">
                <label htmlFor="ev-link">Online Meeting / Stream Link</label>
                <input
                  id="ev-link"
                  className="input"
                  type="url"
                  value={form.meetingLink}
                  onChange={(e) =>
                    setForm({ ...form, meetingLink: e.target.value })
                  }
                  placeholder="https://meet.google.com/..."
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="ev-audience">Who Should Attend</label>
              <input
                id="ev-audience"
                className="input"
                value={form.audience}
                onChange={(e) =>
                  setForm({ ...form, audience: e.target.value })
                }
                placeholder="CICS Faculty & Students (BSIT / BSIS)"
              />
            </div>

            <div className="field">
              <label htmlFor="ev-ay">Academic Year</label>
              <input
                id="ev-ay"
                className="input"
                value={form.academicYear}
                onChange={(e) =>
                  setForm({ ...form, academicYear: e.target.value })
                }
                placeholder="2025-2026"
              />
            </div>

            <div className="field">
              <label htmlFor="ev-sem">Semester</label>
              <select
                id="ev-sem"
                className="select"
                value={form.semester}
                onChange={(e) => setForm({ ...form, semester: e.target.value })}
              >
                {semesters.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="ev-status">Status</label>
              <select
                id="ev-status"
                className="select"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="upcoming">Upcoming</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div className="field form-span-2">
              <label htmlFor="ev-guidelines">Attendee Guidelines / Reminders</label>
              <input
                id="ev-guidelines"
                className="input"
                value={form.guidelines}
                onChange={(e) =>
                  setForm({ ...form, guidelines: e.target.value })
                }
                placeholder="e.g. Please arrive 15 minutes early in college uniform / business casual."
              />
            </div>

            <div className="field form-span-2">
              <label htmlFor="ev-desc">Description</label>
              <textarea
                id="ev-desc"
                className="textarea"
                rows={2}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
            </div>

            <div className="field form-span-2">
              <label>Assign Faculty Reviewers</label>
              {facultyList.length === 0 ? (
                <span className="field-hint">
                  No faculty accounts found. Add faculty under Faculty &amp; Reviewers first.
                </span>
              ) : (
                <div
                  style={{
                    display: "flex",
                    gap: 10,
                    flexWrap: "wrap",
                    padding: 10,
                    borderRadius: 8,
                    border: "1px solid var(--border)",
                  }}
                >
                  {facultyList.map((fac) => (
                    <label
                      key={fac._id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        fontSize: "0.86rem",
                        textTransform: "none",
                        letterSpacing: "normal",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={form.reviewers.includes(fac._id)}
                        onChange={() => onToggleReviewer(fac._id)}
                      />
                      {fac.name}
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="field form-span-2">
              <label>Presentation Schedule Entries</label>
              <div className="colloquium-entry-add-grid">
                <select
                  className="select"
                  value={selectedPaperId}
                  onChange={(e) => setSelectedPaperId(e.target.value)}
                >
                  <option value="">Select research paper...</option>
                  {paperOptions.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.title} ({p.course} · {p.status})
                    </option>
                  ))}
                </select>
                <input
                  className="input"
                  placeholder="Presenter name (optional)"
                  value={presenterName}
                  onChange={(e) => setPresenterName(e.target.value)}
                />
                <input
                  className="input"
                  placeholder="Time slot (e.g. 9:00 AM)"
                  value={scheduleSlot}
                  onChange={(e) => setScheduleSlot(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={onAddEntry}
                >
                  Add
                </button>
              </div>

              {form.entries.length > 0 && (
                <div style={{ marginTop: 8, display: "grid", gap: 6 }}>
                  {form.entries.map((entry, idx) => (
                    <div
                      key={`${entry.paper}-${idx}`}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "6px 10px",
                        borderRadius: 6,
                        background: "var(--surface-muted)",
                        border: "1px solid var(--border)",
                        fontSize: "0.86rem",
                      }}
                    >
                      <span>
                        {entry.paperTitle}
                        {entry.presenterName ? ` — ${entry.presenterName}` : ""}
                        {entry.scheduleSlot ? ` (${entry.scheduleSlot})` : ""}
                      </span>
                      <button
                        type="button"
                        className="btn-link"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            entries: prev.entries.filter((_, i) => i !== idx),
                          }))
                        }
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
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
                : editingId
                ? "Update Event"
                : "Create Event"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ColloquiumEventModal;
