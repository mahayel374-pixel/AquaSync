import { useEffect, useState, useCallback } from "react";
import api from "../api/axiosClient";
import ProfileMenu from "../components/ProfileMenu";
import {
  Droplets,
  ClipboardList,
  Clock,
  CheckCircle2,
  RefreshCw,
  LogOut,
  Search,
  X,
  AlertTriangle,
} from "lucide-react";
import "./IssueDashboard.css";

const PRIORITY_OPTIONS = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
const PRIORITY_SLA_DAYS = {
  CRITICAL: 1,
  HIGH: 2,
  MEDIUM: 4,
  LOW: 7,
};

const STATUS_FILTERS = [
  "ALL",
  "OPEN",
  "DUPLICATE",
  "ACCEPTED",
  "INSPECTING",
  "IN_PROGRESS",
  "RESOLVED",
  "REOPENED",
];

// Returns YYYY-MM-DD for <input type="date" />
function toDateInputValue(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getDefaultDueDateStr(priority) {
  const days = PRIORITY_SLA_DAYS[priority] ?? 4;
  const due = new Date();
  due.setHours(0, 0, 0, 0);
  due.setDate(due.getDate() + days);
  return toDateInputValue(due);
}

// Formats "YYYY-MM-DD" into "Dec 20, 2026 - 2 days"
function formatDueSummary(dateInputStr) {
  if (!dateInputStr) return "";
  const [y, m, d] = dateInputStr.split("-").map(Number);
  const due = new Date(y, m - 1, d);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const diffDays = Math.round((due - today) / (1000 * 60 * 60 * 24));
  const dateStr = due.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const dayLabel =
    diffDays === 1
      ? "1 day"
      : diffDays === -1
      ? "1 day ago"
      : diffDays < 0
      ? `${Math.abs(diffDays)} days ago`
      : diffDays === 0
      ? "Today"
      : `${diffDays} days`;

  return `${dateStr} - ${dayLabel}`;
}

function IssueDashboard({ user, onLogout }) {
  const [issues, setIssues] = useState([]);
  const [allIssues, setAllIssues] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const [selectedIssue, setSelectedIssue] = useState(null);
  const [activeAction, setActiveAction] = useState("");

  const [priorityForm, setPriorityForm] = useState({
    estimatedSeverity: 3,
    estimatedAffectedPeople: 10,
    criticalFacility: false,
  });

  const [assignForm, setAssignForm] = useState({
    technicianId: "",
    priority: "MEDIUM",
    dueDate: getDefaultDueDateStr("MEDIUM"),
    notes: "",
  });

  const [verifyForm, setVerifyForm] = useState({
    approved: true,
    notes: "",
  });

  const [duplicateForm, setDuplicateForm] = useState({
    canonicalIssueId: "",
    notes: "",
  });

  const fetchDashboardData = useCallback(async (status = statusFilter) => {
    setLoading(true);
    try {
      const params = status && status !== "ALL" ? { status } : {};
      const [filteredRes, allRes, techRes] = await Promise.all([
        api.get("/api/coordinator/issues", { params }),
        api.get("/api/coordinator/issues"),
        api.get("/api/coordinator/technicians").catch(() => ({ data: [] })),
      ]);

      setIssues(Array.isArray(filteredRes.data) ? filteredRes.data : []);
      setAllIssues(Array.isArray(allRes.data) ? allRes.data : []);
      setTechnicians(Array.isArray(techRes.data) ? techRes.data : []);
    } catch (err) {
      setMessage({
        type: "error",
        text:
          err.response?.data?.error ||
          "Failed to load issues. Check that Spring Boot is running.",
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchDashboardData(statusFilter);
  }, [statusFilter, fetchDashboardData]);

  const openAction = (issue, action) => {
    setSelectedIssue(issue);
    setActiveAction(action);
    setMessage(null);

    if (action === "priority") {
      setPriorityForm({
        estimatedSeverity: 3,
        estimatedAffectedPeople: issue.affectedCount || 1,
        criticalFacility: Boolean(issue.nearCriticalFacility),
      });
    } else if (action === "assign") {
      const initialPriority = issue.priority || "MEDIUM";
      setAssignForm({
        technicianId: technicians[0]?.id || "",
        priority: initialPriority,
        dueDate: getDefaultDueDateStr(initialPriority),
        notes: "",
      });
    } else if (action === "verify") {
      setVerifyForm({ approved: true, notes: "" });
    } else if (action === "duplicate") {
      setDuplicateForm({ canonicalIssueId: "", notes: "" });
    }
  };

  const closeAction = () => {
    setSelectedIssue(null);
    setActiveAction("");
  };

  const handlePrioritySubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/api/coordinator/issues/${selectedIssue.id}/priority`, {
        estimatedSeverity: Number(priorityForm.estimatedSeverity),
        estimatedAffectedPeople: Number(priorityForm.estimatedAffectedPeople),
        criticalFacility: Boolean(priorityForm.criticalFacility),
      });
      setMessage({
        type: "success",
        text: `Priority updated for Issue #${selectedIssue.id}.`,
      });
      closeAction();
      fetchDashboardData();
    } catch (err) {
      setMessage({
        type: "error",
        text: err.response?.data?.error || "Failed to update priority.",
      });
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignForm.technicianId) {
      setMessage({ type: "error", text: "Please select a technician." });
      return;
    }

    const dueSummary = formatDueSummary(assignForm.dueDate);
    const trimmedNotes = assignForm.notes.trim();
    const combinedNotes = trimmedNotes
      ? `[Due: ${dueSummary}] ${trimmedNotes}`
      : `[Due: ${dueSummary}]`;

    try {
      await api.post(`/api/coordinator/issues/${selectedIssue.id}/assign`, {
        technicianId: Number(assignForm.technicianId),
        priority: assignForm.priority,
        notes: combinedNotes,
      });
      setMessage({
        type: "success",
        text: `Technician assigned to Issue #${selectedIssue.id} (Due: ${dueSummary}).`,
      });
      closeAction();
      fetchDashboardData();
    } catch (err) {
      setMessage({
        type: "error",
        text: err.response?.data?.error || "Failed to assign technician.",
      });
    }
  };

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/api/coordinator/issues/${selectedIssue.id}/verify`, {
        approved: Boolean(verifyForm.approved),
        notes: verifyForm.notes,
      });
      setMessage({
        type: "success",
        text: `Issue #${selectedIssue.id} ${
          verifyForm.approved ? "approved" : "rejected"
        }.`,
      });
      closeAction();
      fetchDashboardData();
    } catch (err) {
      setMessage({
        type: "error",
        text: err.response?.data?.error || "Failed to verify issue.",
      });
    }
  };

  const handleDuplicateSubmit = async (e) => {
    e.preventDefault();
    if (!duplicateForm.canonicalIssueId) {
      setMessage({
        type: "error",
        text: "Please select the main (canonical) issue.",
      });
      return;
    }
    try {
      await api.post(`/api/coordinator/issues/${selectedIssue.id}/duplicate`, {
        canonicalIssueId: Number(duplicateForm.canonicalIssueId),
        notes: duplicateForm.notes,
      });
      setMessage({
        type: "success",
        text: `Issue #${selectedIssue.id} marked as duplicate of #${duplicateForm.canonicalIssueId}.`,
      });
      closeAction();
      fetchDashboardData();
    } catch (err) {
      setMessage({
        type: "error",
        text: err.response?.data?.error || "Failed to mark as duplicate.",
      });
    }
  };

  // KPI summary counts
  const totalCount = allIssues.length;
  const pendingCount = allIssues.filter((i) =>
    ["OPEN", "ACCEPTED", "INSPECTING", "IN_PROGRESS", "REOPENED"].includes(i.status)
  ).length;
  const resolvedCount = allIssues.filter((i) => i.status === "RESOLVED").length;

  const filteredIssues = issues.filter((issue) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      String(issue.id).includes(q) ||
      issue.category?.toLowerCase().includes(q) ||
      issue.description?.toLowerCase().includes(q) ||
      issue.address?.toLowerCase().includes(q) ||
      issue.reporter?.name?.toLowerCase().includes(q)
    );
  });

  const getStatusClass = (status) =>
    `aqua-badge badge-${(status || "open").toLowerCase()}`;

  const getPriorityClass = (priority) =>
    `prio-${(priority || "low").toLowerCase()}`;

  const todayMinDate = toDateInputValue(new Date());
  const dueSummaryText = formatDueSummary(assignForm.dueDate);

  return (
    <div className="aqua-page">
      {/* Top Ocean Navbar */}
      <header
        className="aqua-navbar"
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #0c4a6e 100%)",
          boxShadow: "0 4px 20px rgba(15, 23, 42, 0.15)",
        }}
      >
        <div className="aqua-brand">
          <div
            className="aqua-logo-box"
            style={{
              backgroundColor: "rgba(56, 189, 248, 0.15)",
              border: "1px solid rgba(56, 189, 248, 0.3)",
              color: "#38bdf8",
            }}
          >
            <Droplets size={22} />
          </div>
          <div>
            <div className="aqua-brand-title">AquaSync</div>
            <div className="aqua-brand-sub" style={{ color: "#bae6fd" }}>
              COORDINATOR PORTAL
            </div>
          </div>
        </div>

        <div className="aqua-nav-actions" style={{ gap: "10px", flexWrap: "wrap" }}>
          <ProfileMenu user={user} />
          <button
            className="aqua-refresh-btn"
            onClick={() => fetchDashboardData()}
            disabled={loading}
          >
            <RefreshCw
              size={14}
              style={{
                transform: loading ? "rotate(360deg)" : "none",
                transition: "transform 0.5s ease",
              }}
            />
            {loading ? "Syncing..." : "Refresh"}
          </button>
          <button className="aqua-logout-btn" onClick={onLogout}>
            <LogOut size={14} />
            Logout
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="aqua-container">
        <div className="aqua-hero">
          <h1>Coordinator Operations Dashboard</h1>
          <p>Real-time overview of reported water issues, prioritization, and duplicate tracking.</p>
        </div>

        {/* KPI Cards */}
        <section className="aqua-stats-grid">
          <div className="aqua-stat-card blue">
            <div className="aqua-stat-icon">
              <ClipboardList size={22} />
            </div>
            <div>
              <div className="aqua-stat-label">Total Issues</div>
              <div className="aqua-stat-value">{totalCount}</div>
            </div>
          </div>

          <div className="aqua-stat-card amber">
            <div className="aqua-stat-icon">
              <Clock size={22} />
            </div>
            <div>
              <div className="aqua-stat-label">Pending / Active</div>
              <div className="aqua-stat-value">{pendingCount}</div>
            </div>
          </div>

          <div className="aqua-stat-card green">
            <div className="aqua-stat-icon">
              <CheckCircle2 size={22} />
            </div>
            <div>
              <div className="aqua-stat-label">Resolved</div>
              <div className="aqua-stat-value">{resolvedCount}</div>
            </div>
          </div>
        </section>

        {/* Main White Panel */}
        <section className="aqua-card">
          <div className="aqua-card-header">
            <div>
              <h2 className="aqua-card-title">Reported Water Issues</h2>
              <p className="aqua-card-subtitle">
                Prioritized queue for verification, assignment, and duplicate linking
              </p>
            </div>

            <div className="aqua-card-controls" style={{ flexWrap: "wrap", gap: "10px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  backgroundColor: "#f8fafc",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  padding: "6px 10px",
                  minWidth: "200px",
                }}
              >
                <Search size={15} color="#64748b" />
                <input
                  type="text"
                  placeholder="Search issues..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{
                    border: "none",
                    outline: "none",
                    background: "transparent",
                    fontSize: "0.85rem",
                    color: "#0f172a",
                    width: "100%",
                  }}
                />
              </div>
              <select
                className="aqua-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                {STATUS_FILTERS.map((s) => (
                  <option key={s} value={s}>
                    Status: {s}
                  </option>
                ))}
              </select>
              <span className="aqua-count-pill">
                {filteredIssues.length} {filteredIssues.length === 1 ? "Issue" : "Issues"}
              </span>
            </div>
          </div>

          {message && (
            <div
              className={`aqua-alert ${message.type}`}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "8px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                {message.type === "error" ? (
                  <AlertTriangle size={16} />
                ) : (
                  <CheckCircle2 size={16} />
                )}
                <span>{message.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setMessage(null)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "inherit",
                  cursor: "pointer",
                  display: "flex",
                  padding: "2px",
                }}
              >
                <X size={15} />
              </button>
            </div>
          )}

          {/* Action Panel */}
          {selectedIssue && activeAction && (
            <div className="aqua-action-panel">
              <div className="aqua-action-header">
                <h3>
                  Issue #{selectedIssue.id} — {activeAction.toUpperCase()}
                </h3>
                <button onClick={closeAction} className="aqua-btn-ghost">
                  Cancel
                </button>
              </div>

              {activeAction === "priority" && (
                <form onSubmit={handlePrioritySubmit}>
                  <div className="aqua-form-grid">
                    <div className="aqua-field">
                      <label>Estimated Severity (1–5)</label>
                      <input
                        type="number"
                        min="1"
                        max="5"
                        className="aqua-input"
                        value={priorityForm.estimatedSeverity}
                        onChange={(e) =>
                          setPriorityForm({
                            ...priorityForm,
                            estimatedSeverity: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="aqua-field">
                      <label>Estimated Affected People</label>
                      <input
                        type="number"
                        min="1"
                        className="aqua-input"
                        value={priorityForm.estimatedAffectedPeople}
                        onChange={(e) =>
                          setPriorityForm({
                            ...priorityForm,
                            estimatedAffectedPeople: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="aqua-checkbox-row">
                      <input
                        type="checkbox"
                        id="critFac"
                        checked={priorityForm.criticalFacility}
                        onChange={(e) =>
                          setPriorityForm({
                            ...priorityForm,
                            criticalFacility: e.target.checked,
                          })
                        }
                      />
                      <label htmlFor="critFac">
                        Near critical facility (+20 pts)
                      </label>
                    </div>
                  </div>
                  <button type="submit" className="aqua-btn-primary">
                    Calculate & Save Priority
                  </button>
                </form>
              )}

              {activeAction === "assign" && (
                <form onSubmit={handleAssignSubmit}>
                  <div className="aqua-form-grid">
                    <div className="aqua-field">
                      <label>Technician</label>
                      <select
                        className="aqua-input"
                        value={assignForm.technicianId}
                        onChange={(e) =>
                          setAssignForm({
                            ...assignForm,
                            technicianId: e.target.value,
                          })
                        }
                        required
                      >
                        <option value="">-- Select Technician --</option>
                        {technicians.map((tech) => (
                          <option key={tech.id} value={tech.id}>
                            {tech.name} ({tech.email})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="aqua-field">
                      <label>Priority</label>
                      <select
                        className="aqua-input"
                        value={assignForm.priority}
                        onChange={(e) => {
                          const newPriority = e.target.value;
                          setAssignForm({
                            ...assignForm,
                            priority: newPriority,
                            dueDate: getDefaultDueDateStr(newPriority),
                          });
                        }}
                      >
                        {PRIORITY_OPTIONS.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="aqua-field">
                      <label>Due Date (Calendar)</label>
                      <input
                        type="date"
                        className="aqua-input"
                        min={todayMinDate}
                        value={assignForm.dueDate}
                        onChange={(e) =>
                          setAssignForm({
                            ...assignForm,
                            dueDate: e.target.value,
                          })
                        }
                        required
                      />
                      <div style={{ fontSize: "12px", color: "#0369a1", fontWeight: 600, marginTop: "5px" }}>
                        {dueSummaryText}
                      </div>
                    </div>
                    <div className="aqua-field">
                      <label>Notes</label>
                      <input
                        type="text"
                        className="aqua-input"
                        value={assignForm.notes}
                        onChange={(e) =>
                          setAssignForm({
                            ...assignForm,
                            notes: e.target.value,
                          })
                        }
                        placeholder="Optional assignment instructions"
                      />
                    </div>
                  </div>
                  <button type="submit" className="aqua-btn-primary">
                    Assign Technician
                  </button>
                </form>
              )}

              {activeAction === "verify" && (
                <form onSubmit={handleVerifySubmit}>
                  <div className="aqua-form-grid">
                    <div className="aqua-field">
                      <label>Decision</label>
                      <select
                        className="aqua-input"
                        value={verifyForm.approved ? "true" : "false"}
                        onChange={(e) =>
                          setVerifyForm({
                            ...verifyForm,
                            approved: e.target.value === "true",
                          })
                        }
                      >
                        <option value="true">Approve Resolution</option>
                        <option value="false">Reject / Reopen</option>
                      </select>
                    </div>
                    <div className="aqua-field">
                      <label>Notes</label>
                      <input
                        type="text"
                        className="aqua-input"
                        value={verifyForm.notes}
                        onChange={(e) =>
                          setVerifyForm({
                            ...verifyForm,
                            notes: e.target.value,
                          })
                        }
                        placeholder="Verification remarks"
                      />
                    </div>
                  </div>
                  <button type="submit" className="aqua-btn-primary">
                    Submit Verification
                  </button>
                </form>
              )}

              {activeAction === "duplicate" && (
                <form onSubmit={handleDuplicateSubmit}>
                  <div className="aqua-form-grid">
                    <div className="aqua-field">
                      <label>Canonical (Main) Issue</label>
                      <select
                        className="aqua-input"
                        value={duplicateForm.canonicalIssueId}
                        onChange={(e) =>
                          setDuplicateForm({
                            ...duplicateForm,
                            canonicalIssueId: e.target.value,
                          })
                        }
                        required
                      >
                        <option value="">-- Select Original Issue --</option>
                        {allIssues
                          .filter(
                            (i) => i.id !== selectedIssue.id && !i.duplicateOf
                          )
                          .map((i) => (
                            <option key={i.id} value={i.id}>
                              #{i.id} — {i.category} ({i.address || i.description})
                            </option>
                          ))}
                      </select>
                    </div>
                    <div className="aqua-field">
                      <label>Notes</label>
                      <input
                        type="text"
                        className="aqua-input"
                        value={duplicateForm.notes}
                        onChange={(e) =>
                          setDuplicateForm({
                            ...duplicateForm,
                            notes: e.target.value,
                          })
                        }
                        placeholder="Reason for marking duplicate"
                      />
                    </div>
                  </div>
                  <button type="submit" className="aqua-btn-primary">
                    Mark as Duplicate
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Table or Empty State */}
          {filteredIssues.length === 0 ? (
            <div className="aqua-empty">
              <div className="aqua-empty-circle">
                <Droplets size={24} />
              </div>
              <h3>All caught up!</h3>
              <p>
                {search
                  ? "No water issues match your search."
                  : `No water issues found for this filter (${statusFilter}).`}
              </p>
            </div>
          ) : (
            <div className="aqua-table-wrap">
              <table className="aqua-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Category</th>
                    <th>Description & Address</th>
                    <th>Reporter</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredIssues.map((issue) => (
                    <tr key={issue.id}>
                      <td><strong>#{issue.id}</strong></td>
                      <td>{issue.category}</td>
                      <td>
                        <div className="aqua-desc-title">{issue.description}</div>
                        <div className="aqua-desc-addr">{issue.address}</div>
                      </td>
                      <td>{issue.reporter?.name || "Unknown"}</td>
                      <td>
                        <span className={getPriorityClass(issue.priority)}>
                          {issue.priority || "—"}
                        </span>
                        {issue.priorityScore != null
                          ? ` (${issue.priorityScore})`
                          : ""}
                      </td>
                      <td>
                        <span className={getStatusClass(issue.status)}>
                          {issue.status}
                        </span>
                        {issue.duplicateOf?.id && (
                          <div className="aqua-dup-note">
                            Dup of #{issue.duplicateOf.id}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="aqua-row-actions">
                          <button
                            onClick={() => openAction(issue, "priority")}
                            className="aqua-sm-btn"
                          >
                            Priority
                          </button>
                          <button
                            onClick={() => openAction(issue, "assign")}
                            className="aqua-sm-btn"
                          >
                            Assign
                          </button>
                          <button
                            onClick={() => openAction(issue, "verify")}
                            className="aqua-sm-btn"
                          >
                            Verify
                          </button>
                          {!issue.duplicateOf && (
                            <button
                              onClick={() => openAction(issue, "duplicate")}
                              className="aqua-sm-btn"
                            >
                              Duplicate
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default IssueDashboard;