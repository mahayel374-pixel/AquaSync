import React, { useState, useEffect, useCallback } from "react";
import Header from "./components/Header";
import WarningModal from "./components/WarningModal";
import FeedbackModal from "./components/FeedbackModal";
import {
  fetchMyIssues,
  createIssue,
  uploadIssuePhoto,
  submitIssueFeedback,
} from "./api/api";
import "./App.css";

const getCurrentDateTimeLocal = () => {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
};

const getBrowserLocation = () =>
  new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve({ latitude: 0, longitude: 0 });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          latitude: Number(pos.coords.latitude.toFixed(7)),
          longitude: Number(pos.coords.longitude.toFixed(7)),
        }),
      () => resolve({ latitude: 0, longitude: 0 }),
      { timeout: 5000 }
    );
  });

export default function App() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showWarning, setShowWarning] = useState(false);
  const [feedbackIssue, setFeedbackIssue] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState({ type: "", text: "" });

  const [formData, setFormData] = useState({
    category: "BURST_PIPE",
    description: "",
    address: "",
    estimated_critical_facility: "RESIDENTIAL",
    estimated_effected_people: 1,
    estimated_severity: "MEDIUM",
    observedAt: getCurrentDateTimeLocal(),
  });
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");

  const loadIssues = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchMyIssues();
      setIssues(Array.isArray(data) ? data : []);
    } catch (err) {
      setToast({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    setIssues([]);
    setShowForm(false);
    setToast({ type: "success", text: "Logged out successfully." });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0] || null;
    setPhotoFile(file);
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setPhotoPreview(reader.result);
      reader.readAsDataURL(file);
    } else {
      setPhotoPreview("");
    }
  };

  const handleFormSubmitClick = (e) => {
    e.preventDefault();
    if (!photoFile) {
      setToast({ type: "error", text: "Please upload an issue photo." });
      return;
    }
    setShowWarning(true);
  };

  const handleConfirmSubmit = async () => {
    setShowWarning(false);
    setSubmitting(true);
    setToast({ type: "", text: "" });

    try {
      const coords = await getBrowserLocation();

      const payload = {
        category: formData.category,
        description: formData.description.trim(),
        latitude: coords.latitude,
        longitude: coords.longitude,
        address: formData.address.trim(),
        affectedFacility: formData.estimated_critical_facility,
        affectedCount: Number(formData.estimated_effected_people),
        priority: formData.estimated_severity,
        observedAt:
          formData.observedAt.length === 16
            ? `${formData.observedAt}:00`
            : formData.observedAt,
      };

      const created = await createIssue(payload);
      await uploadIssuePhoto(created.id, photoFile);

      setToast({
        type: "success",
        text: `Issue #${created.id} submitted successfully!`,
      });
      setFormData({
        category: "BURST_PIPE",
        description: "",
        address: "",
        estimated_critical_facility: "RESIDENTIAL",
        estimated_effected_people: 1,
        estimated_severity: "MEDIUM",
        observedAt: getCurrentDateTimeLocal(),
      });
      setPhotoFile(null);
      setPhotoPreview("");
      setShowForm(false);
      loadIssues();
    } catch (err) {
      setToast({ type: "error", text: err.message || "Could not submit issue." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleFeedbackSubmit = async (issueId, feedback) => {
    await submitIssueFeedback(issueId, feedback);
    setToast({ type: "success", text: `Feedback submitted for Issue #${issueId}!` });
  };

  const totalCount = issues.length;
  const resolvedCount = issues.filter((i) => i.status === "RESOLVED").length;
  const pendingCount = totalCount - resolvedCount;

  return (
    <div className="aqua-page">
      <Header
        reporterLabel="Reporter #1"
        onRefresh={loadIssues}
        loading={loading}
        onLogout={handleLogout}
      />

      <main className="aqua-main">
        <div className="aqua-hero">
          <h1>Citizen Reporting Dashboard</h1>
          <p>Submit water issues and track their resolution status in real time.</p>
        </div>

        {toast.text && (
          <div className={`aqua-toast ${toast.type === "error" ? "error" : "success"}`}>
            <span>{toast.text}</span>
            <button onClick={() => setToast({ type: "", text: "" })}>×</button>
          </div>
        )}

        {/* 3 Stat Cards */}
        <section className="aqua-stats-grid">
          <div className="aqua-stat-card accent-blue">
            <div className="aqua-stat-icon icon-blue">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2">
                <rect x="8" y="2" width="8" height="4" rx="1" />
                <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
              </svg>
            </div>
            <div>
              <div className="aqua-stat-label">TOTAL REPORTED</div>
              <div className="aqua-stat-value">{totalCount}</div>
            </div>
          </div>

          <div className="aqua-stat-card accent-orange">
            <div className="aqua-stat-icon icon-orange">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
            <div>
              <div className="aqua-stat-label">PENDING WORK</div>
              <div className="aqua-stat-value">{pendingCount}</div>
            </div>
          </div>

          <div className="aqua-stat-card accent-green">
            <div className="aqua-stat-icon icon-green">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
            <div>
              <div className="aqua-stat-label">RESOLVED</div>
              <div className="aqua-stat-value">{resolvedCount}</div>
            </div>
          </div>
        </section>

        {/* Report Issue Form */}
        {showForm && (
          <section className="aqua-panel">
            <div className="aqua-panel-header">
              <div>
                <h2>Report a Water Issue</h2>
                <p>All fields marked with * are required. Latitude & longitude are extracted from the photo automatically.</p>
              </div>
              <button type="button" className="aqua-btn-cancel" onClick={() => setShowForm(false)}>
                Close
              </button>
            </div>

            <form className="aqua-form-grid" onSubmit={handleFormSubmitClick}>
              <label>
                <span>Category <span className="req-star">*</span></span>
                <select name="category" value={formData.category} onChange={handleChange} required>
                  <option value="BURST_PIPE">Burst Pipe</option>
                  <option value="OVERFLOWING_TANK">Overflowing Tank</option>
                  <option value="DAMAGED_PIPE">Damaged Pipe</option>
                  <option value="LEAKING_TAP">Leaking Tap</option>
                  <option value="OTHER">Other</option>
                </select>
              </label>

              <label>
                <span>Estimated Critical Facility <span className="req-star">*</span></span>
                <select
                  name="estimated_critical_facility"
                  value={formData.estimated_critical_facility}
                  onChange={handleChange}
                  required
                >
                  <option value="RESIDENTIAL">Residential</option>
                  <option value="MARKET">Market</option>
                  <option value="HOSPITAL_OR_SCHOOL">Hospital or School</option>
                </select>
              </label>

              <label className="span-2">
                <span>Description <span className="req-star">*</span></span>
                <textarea
                  name="description"
                  rows={2}
                  value={formData.description}
                  onChange={handleChange}
                  required
                  placeholder="Describe the water issue..."
                />
              </label>

              <label className="span-2">
                <span>Address <span className="req-star">*</span></span>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  required
                  placeholder="Street, area, landmark"
                />
              </label>

              <label>
                <span>Estimated Affected People <span className="req-star">*</span></span>
                <input
                  type="number"
                  name="estimated_effected_people"
                  min="1"
                  value={formData.estimated_effected_people}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                <span>Estimated Severity <span className="req-star">*</span></span>
                <select
                  name="estimated_severity"
                  value={formData.estimated_severity}
                  onChange={handleChange}
                  required
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="CRITICAL">Critical</option>
                </select>
              </label>

              <label>
                <span>Observed Date & Time <span className="req-star">*</span></span>
                <input
                  type="datetime-local"
                  name="observedAt"
                  value={formData.observedAt}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                <span>Upload Issue Photo <span className="req-star">*</span></span>
                <input type="file" accept="image/*" onChange={handlePhotoChange} required />
                <span className="aqua-hint">Photo GPS is extracted automatically by the backend.</span>
              </label>

              {photoPreview && (
                <div className="span-2">
                  <img
                    src={photoPreview}
                    alt="Preview"
                    style={{ maxHeight: 160, borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
              )}

              <div className="aqua-form-actions span-2">
                <button type="button" className="aqua-btn-cancel" onClick={() => setShowForm(false)}>
                  Cancel
                </button>
                <button type="submit" className="aqua-btn-submit" disabled={submitting}>
                  {submitting ? "Submitting..." : "Submit Issue"}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Issues Queue Panel */}
        <section className="aqua-panel">
          <div className="aqua-panel-header">
            <div>
              <h2>Reported Water Issues</h2>
              <p>Prioritized queue based on severity and impact</p>
            </div>
            <div className="aqua-panel-actions">
              <button
                type="button"
                className="aqua-btn-primary"
                onClick={() => setShowForm((v) => !v)}
              >
                {showForm ? "Hide Form" : "+ Report Issue"}
              </button>
              <span className="aqua-count-badge">
                {totalCount} {totalCount === 1 ? "Issue" : "Issues"}
              </span>
            </div>
          </div>

          {totalCount === 0 ? (
            <div className="aqua-empty-state">
              <div className="aqua-empty-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.8">
                  <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
                </svg>
              </div>
              <h3>All caught up!</h3>
              <p>
                No water issues have been reported yet.
                <br />
                Click <strong>+ Report Issue</strong> to submit a new report.
              </p>
            </div>
          ) : (
            <div className="aqua-issue-list">
              {issues.map((issue) => (
                <div className="aqua-issue-row" key={issue.id}>
                  <div>
                    <div className="aqua-issue-title">
                      <span>#{issue.id} · {issue.category?.replace(/_/g, " ")}</span>
                      <span className={`aqua-priority p-${(issue.priority || "MEDIUM").toLowerCase()}`}>
                        {issue.priority}
                      </span>
                    </div>
                    <p className="aqua-issue-desc">{issue.description}</p>
                    <div className="aqua-issue-meta">
                      <span>{issue.address}</span>
                      <span>·</span>
                      <span>{issue.affectedFacility}</span>
                      <span>·</span>
                      <span>{issue.affectedCount} affected</span>
                      <span>·</span>
                      <span>Lat: {issue.latitude}, Lng: {issue.longitude}</span>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span className="aqua-status-chip">{issue.status || "OPEN"}</span>
                    {issue.status === "RESOLVED" && (
                      <button
                        type="button"
                        className="aqua-btn-cancel"
                        onClick={() => setFeedbackIssue(issue)}
                      >
                        Feedback
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <WarningModal
        open={showWarning}
        onCancel={() => setShowWarning(false)}
        onConfirm={handleConfirmSubmit}
      />

      <FeedbackModal
        issue={feedbackIssue}
        onClose={() => setFeedbackIssue(null)}
        onSubmit={handleFeedbackSubmit}
      />
    </div>
  );
}