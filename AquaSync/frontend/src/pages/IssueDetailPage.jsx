import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  GitMerge,
  MapPin,
  Star,
  UserCheck,
  AlertTriangle,
  ExternalLink,
  Image as ImageIcon,
} from 'lucide-react';
import AppLayout from '../components/AppLayout';
import IssueMap from '../components/IssueMap';
import IssueTimeline from '../components/IssueTimeline';
import IssueIntelligencePanel from '../components/IssueIntelligencePanel';
import AuthenticityPanel from '../components/AuthenticityPanel';
import { ErrorAlert, LoadingState } from '../components/CommonUI';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import { coordinatorApi, issuesApi, reporterApi } from '../api/services';
import { extractErrorMessage, resolveMediaUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ISSUE_STATUSES, PRIORITIES, formatDateTime, formatEnumLabel } from '../utils/format';

export default function IssueDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const isCoordinator = user?.role === 'COORDINATOR' || user?.role === 'ADMIN';
  const isReporter = user?.role === 'REPORTER';

  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Coordinator state
  const [technicians, setTechnicians] = useState([]);
  const [dupCandidates, setDupCandidates] = useState([]);
  const [triagePriority, setTriagePriority] = useState('MEDIUM');
  const [triageStatus, setTriageStatus] = useState('OPEN');
  const [triageNotes, setTriageNotes] = useState('');
  const [assignTechId, setAssignTechId] = useState('');
  const [assignDueAt, setAssignDueAt] = useState('');
  const [assignNotes, setAssignNotes] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  // Feedback state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  const loadIssue = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await issuesApi.getDetail(id);
      setIssue(data);
      setTriagePriority(data.priority || 'MEDIUM');
      setTriageStatus(data.status || 'OPEN');

      if (isCoordinator) {
        const [techList, dups] = await Promise.all([
          coordinatorApi.getTechnicians().catch(() => []),
          coordinatorApi.getPotentialDuplicates(id, 300).catch(() => []),
        ]);
        setTechnicians(Array.isArray(techList) ? techList : []);
        setDupCandidates(Array.isArray(dups) ? dups : []);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load issue details.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIssue();
  }, [id]);

  const handleTriage = async (e) => {
    e.preventDefault();
    setActionBusy(true);
    try {
      await coordinatorApi.triageIssue(id, {
        priority: triagePriority,
        status: triageStatus,
        notes: triageNotes.trim() || undefined,
      });
      toast.success('Issue triage updated.');
      setTriageNotes('');
      await loadIssue();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not update triage.'));
    } finally {
      setActionBusy(false);
    }
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!assignTechId) {
      toast.warning('Please select an available technician.');
      return;
    }
    setActionBusy(true);
    try {
      await coordinatorApi.assignTechnician(id, {
        technicianId: Number(assignTechId),
        priority: triagePriority,
        dueAt: assignDueAt ? (assignDueAt.length === 16 ? `${assignDueAt}:00` : assignDueAt) : null,
        notes: assignNotes.trim() || undefined,
      });
      toast.success('Technician assigned successfully!');
      setAssignNotes('');
      await loadIssue();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Assignment failed.'));
    } finally {
      setActionBusy(false);
    }
  };

  const handleVerify = async (approved) => {
    setActionBusy(true);
    try {
      await coordinatorApi.verifyIssue(id, {
        approved,
        notes: approved ? 'Verified and closed.' : 'Reopened for further inspection.',
      });
      toast.success(approved ? 'Issue verified as resolved.' : 'Issue reopened.');
      await loadIssue();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Verification failed.'));
    } finally {
      setActionBusy(false);
    }
  };

  const handleLinkDuplicate = async (canonicalIssueId) => {
    setActionBusy(true);
    try {
      await coordinatorApi.markAsDuplicate(id, { canonicalIssueId });
      toast.success(`Linked issue #${id} as duplicate of #${canonicalIssueId}.`);
      await loadIssue();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not link duplicate.'));
    } finally {
      setActionBusy(false);
    }
  };

  const handleToggleFake = async (flagged) => {
    setActionBusy(true);
    try {
      await issuesApi.flagFake(id, flagged);
      toast.success(flagged ? 'Flagged for manual authenticity review.' : 'Review flag cleared.');
      await loadIssue();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not update flag.'));
    } finally {
      setActionBusy(false);
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    setSubmittingFeedback(true);
    try {
      await reporterApi.submitFeedback(id, { rating, comment: comment.trim() });
      toast.success('Thank you! Your feedback has been submitted.');
      setComment('');
      await loadIssue();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not submit feedback.'));
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const beforePhotos = (issue?.media || []).filter((m) => m.mediaType !== 'AFTER_PHOTO');
  const afterPhotos = (issue?.media || []).filter((m) => m.mediaType === 'AFTER_PHOTO');

  return (
    <AppLayout
      title={issue ? `Issue #${issue.id} — ${formatEnumLabel(issue.category)}` : 'Issue Details'}
      subtitle={issue?.address || 'Detailed tracking, evidence, and timeline'}
      actions={
        <button type="button" onClick={() => navigate(-1)} className="btn-aqua-outline btn-sm">
          <ArrowLeft size={15} /> Back
        </button>
      }
    >
      <ErrorAlert message={error} onRetry={loadIssue} />

      {loading ? (
        <LoadingState message="Loading issue details..." />
      ) : issue ? (
        <>
          {issue.duplicateOfId && (
            <div className="alert alert-secondary border-0 d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
              <div className="d-flex align-items-center gap-2 small">
                <GitMerge size={16} />
                <span>
                  This report is linked as a duplicate of canonical issue{' '}
                  <strong>#{issue.duplicateOfId}</strong>.
                </span>
              </div>
              <Link to={`/issues/${issue.duplicateOfId}`} className="btn btn-sm btn-outline-dark rounded-pill px-3">
                Open Canonical Issue #{issue.duplicateOfId}
              </Link>
            </div>
          )}

          {issue.markedFake && (
            <div className="alert alert-danger border-0 d-flex align-items-center gap-2 small mb-4">
              <AlertTriangle size={17} />
              <span>
                <strong>Flagged for Manual Review:</strong> A coordinator marked this report for
                authenticity verification. This does not prove the report is fake.
              </span>
            </div>
          )}

          <div className="row g-4">
            {/* Left column: main details, photos, resolution, feedback, timeline */}
            <div className="col-lg-8">
              <div className="aqua-card-static mb-4">
                <div className="aqua-card-header">
                  <div className="d-flex flex-wrap align-items-center gap-2">
                    <StatusBadge status={issue.status} />
                    <PriorityBadge priority={issue.priority} score={issue.priorityScore} />
                    {issue.duplicateCount > 0 && (
                      <span className="badge bg-secondary-subtle text-secondary-emphasis rounded-pill">
                        {issue.duplicateCount} linked duplicate{issue.duplicateCount > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                  <span className="small text-muted">
                    Reported {formatDateTime(issue.createdAt)}
                  </span>
                </div>
                <div className="aqua-card-body">
                  <h6 className="fw-bold text-dark mb-2">Description</h6>
                  <p className="text-secondary mb-4" style={{ lineHeight: 1.6 }}>
                    {issue.description}
                  </p>

                  <div className="row g-3 small">
                    <div className="col-sm-6 col-md-4">
                      <div className="text-muted mb-1">Reported By</div>
                      <div className="fw-semibold text-dark">{issue.reporterName || 'Resident'}</div>
                      {isCoordinator && issue.reporterEmail && (
                        <div className="text-muted" style={{ fontSize: 12 }}>{issue.reporterEmail}</div>
                      )}
                    </div>
                    <div className="col-sm-6 col-md-4">
                      <div className="text-muted mb-1">Estimated Severity</div>
                      <div className="fw-semibold text-dark">{formatEnumLabel(issue.estimatedSeverity)}</div>
                    </div>
                    <div className="col-sm-6 col-md-4">
                      <div className="text-muted mb-1">Affected Zone</div>
                      <div className="fw-semibold text-dark">{formatEnumLabel(issue.affectedZone)}</div>
                    </div>
                    <div className="col-sm-6 col-md-4">
                      <div className="text-muted mb-1">Observed At</div>
                      <div className="fw-semibold text-dark">{formatDateTime(issue.observedAt)}</div>
                    </div>
                    <div className="col-sm-6 col-md-4">
                      <div className="text-muted mb-1">Near Critical Facility</div>
                      <div className="fw-semibold text-dark">
                        {issue.nearCriticalFacility
                          ? `Yes${issue.criticalFacilityType ? ` (${issue.criticalFacilityType})` : ''}`
                          : 'No'}
                      </div>
                    </div>
                    <div className="col-sm-6 col-md-4">
                      <div className="text-muted mb-1">Authenticity Declaration</div>
                      <div className={`fw-semibold ${issue.declarationAccepted ? 'text-success' : 'text-warning'}`}>
                        {issue.declarationAccepted ? 'Accepted' : 'Not confirmed'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Photos */}
              <div className="aqua-card-static mb-4">
                <div className="aqua-card-header">
                  <div className="d-flex align-items-center gap-2">
                    <ImageIcon size={18} color="#0d8a93" />
                    <h6 className="mb-0 fw-bold">Submitted &amp; Completion Photos</h6>
                  </div>
                </div>
                <div className="aqua-card-body">
                  {beforePhotos.length === 0 && afterPhotos.length === 0 ? (
                    <div className="small text-muted">No photos attached to this report yet.</div>
                  ) : (
                    <div className="row g-3">
                      {beforePhotos.map((m) => (
                        <div className="col-sm-6" key={m.id}>
                          <div className="border rounded-3 overflow-hidden bg-light">
                            <img
                              src={resolveMediaUrl(m.fileUrl)}
                              alt="Before repair"
                              className="w-100"
                              style={{ height: 220, objectFit: 'cover' }}
                            />
                            <div className="px-3 py-2 d-flex justify-content-between align-items-center small bg-white">
                              <span className="fw-semibold">Reported Photo</span>
                              <a
                                href={resolveMediaUrl(m.fileUrl)}
                                target="_blank"
                                rel="noreferrer"
                                className="text-decoration-none d-inline-flex align-items-center gap-1"
                              >
                                Open <ExternalLink size={12} />
                              </a>
                            </div>
                          </div>
                        </div>
                      ))}
                      {afterPhotos.map((m) => (
                        <div className="col-sm-6" key={m.id}>
                          <div className="border border-success rounded-3 overflow-hidden bg-light">
                            <img
                              src={resolveMediaUrl(m.fileUrl)}
                              alt="After repair evidence"
                              className="w-100"
                              style={{ height: 220, objectFit: 'cover' }}
                            />
                            <div className="px-3 py-2 d-flex justify-content-between align-items-center small bg-white">
                              <span className="fw-semibold text-success">After-Repair Evidence</span>
                              <a
                                href={resolveMediaUrl(m.fileUrl)}
                                target="_blank"
                                rel="noreferrer"
                                className="text-decoration-none d-inline-flex align-items-center gap-1"
                              >
                                Open <ExternalLink size={12} />
                              </a>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Resolution Summary */}
              {issue.resolution && (
                <div className="aqua-card-static mb-4 border-success-subtle">
                  <div className="aqua-card-header" style={{ background: '#ecfdf5' }}>
                    <div className="d-flex align-items-center gap-2">
                      <CheckCircle2 size={18} color="#059669" />
                      <h6 className="mb-0 fw-bold text-success-emphasis">Resolution &amp; Evidence</h6>
                    </div>
                    <span className="small text-muted">
                      Resolved {formatDateTime(issue.resolution.resolvedAt)}
                    </span>
                  </div>
                  <div className="aqua-card-body">
                    <div className="small text-muted mb-1 fw-semibold">Repair Notes</div>
                    <p className="small text-dark mb-3">{issue.resolution.repairNotes}</p>
                    {issue.resolution.evidenceUrl && (
                      <div className="d-flex flex-wrap align-items-center gap-3">
                        <img
                          src={resolveMediaUrl(issue.resolution.evidenceUrl)}
                          alt="Resolution evidence"
                          className="rounded-3 border"
                          style={{ width: 220, height: 140, objectFit: 'cover' }}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                        <a
                          href={resolveMediaUrl(issue.resolution.evidenceUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-aqua-outline btn-sm"
                        >
                          View Completion Evidence <ExternalLink size={14} />
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Reporter Feedback */}
              {(issue.status === 'RESOLVED' || (issue.feedback && issue.feedback.length > 0)) && (
                <div className="aqua-card-static mb-4">
                  <div className="aqua-card-header">
                    <div className="d-flex align-items-center gap-2">
                      <Star size={18} color="#d97706" />
                      <h6 className="mb-0 fw-bold">Reporter Feedback</h6>
                    </div>
                  </div>
                  <div className="aqua-card-body">
                    {issue.feedback && issue.feedback.length > 0 ? (
                      issue.feedback.map((f) => (
                        <div key={f.id} className="p-3 rounded-3 bg-light border">
                          <div className="d-flex justify-content-between align-items-center mb-1">
                            <span className="fw-semibold small">{f.reporterName}</span>
                            <span className="d-inline-flex align-items-center gap-1 fw-bold text-warning">
                              {Array.from({ length: f.rating }).map((_, idx) => (
                                <Star key={idx} size={14} fill="#f59e0b" color="#f59e0b" />
                              ))}
                              <span className="text-dark ms-1 small">{f.rating}/5</span>
                            </span>
                          </div>
                          {f.comment && <p className="small text-secondary mb-1">{f.comment}</p>}
                          <div className="text-muted" style={{ fontSize: 11.5 }}>
                            Submitted {formatDateTime(f.createdAt)}
                          </div>
                        </div>
                      ))
                    ) : isReporter && issue.reporterId === user?.userId && issue.status === 'RESOLVED' ? (
                      <form onSubmit={handleFeedbackSubmit}>
                        <p className="small text-secondary mb-3">
                          Your issue has been resolved. Please rate the repair quality and add any comments.
                        </p>
                        <div className="mb-3">
                          <label className="form-label-aqua">Rating</label>
                          <div className="d-flex gap-2">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => setRating(star)}
                                className={`btn btn-sm rounded-3 px-3 ${
                                  rating >= star ? 'btn-warning text-dark' : 'btn-outline-secondary'
                                }`}
                              >
                                <Star
                                  size={15}
                                  fill={rating >= star ? '#0f172a' : 'none'}
                                  className="me-1"
                                />
                                {star}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="mb-3">
                          <label className="form-label-aqua">Comments (Optional)</label>
                          <textarea
                            rows={3}
                            className="form-control"
                            placeholder="Share whether the leak is completely fixed and how timely the response was..."
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                          />
                        </div>
                        <button type="submit" disabled={submittingFeedback} className="btn-aqua btn-sm">
                          {submittingFeedback ? 'Submitting...' : 'Submit Feedback'}
                        </button>
                      </form>
                    ) : (
                      <div className="small text-muted">No feedback submitted by the reporter yet.</div>
                    )}
                  </div>
                </div>
              )}

              {/* Map */}
              <div className="aqua-card-static mb-4">
                <div className="aqua-card-header">
                  <div className="d-flex align-items-center gap-2">
                    <MapPin size={18} color="#0d8a93" />
                    <h6 className="mb-0 fw-bold">Location</h6>
                  </div>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${issue.latitude},${issue.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="small fw-semibold text-decoration-none d-inline-flex align-items-center gap-1"
                    style={{ color: '#0d8a93' }}
                  >
                    Directions <ExternalLink size={13} />
                  </a>
                </div>
                <div className="aqua-card-body">
                  <div className="small text-secondary mb-2">
                    {issue.address} ({Number(issue.latitude).toFixed(5)}, {Number(issue.longitude).toFixed(5)})
                  </div>
                  <IssueMap
                    pins={[issue]}
                    center={[Number(issue.latitude), Number(issue.longitude)]}
                    zoom={16}
                    height={260}
                    showPopups={false}
                  />
                </div>
              </div>

              {/* Timeline */}
              <div className="aqua-card-static">
                <div className="aqua-card-header">
                  <h6 className="mb-0 fw-bold">Activity Timeline</h6>
                </div>
                <div className="aqua-card-body">
                  <IssueTimeline events={issue.events} />
                </div>
              </div>
            </div>

            {/* Right column: Intelligence, Assignment, Coordinator actions */}
            <div className="col-lg-4 d-flex flex-column gap-4">
              <IssueIntelligencePanel issueId={issue.id} />

              {issue.workOrder && (
                <div className="aqua-card-static">
                  <div className="aqua-card-header">
                    <div className="d-flex align-items-center gap-2">
                      <UserCheck size={18} color="#0d8a93" />
                      <h6 className="mb-0 fw-bold">Assigned Work Order</h6>
                    </div>
                    <StatusBadge status={issue.workOrder.status} />
                  </div>
                  <div className="aqua-card-body small">
                    <div className="d-flex justify-content-between mb-2">
                      <span className="text-muted">Work Order ID</span>
                      <span className="fw-bold">#{issue.workOrder.id}</span>
                    </div>
                    <div className="d-flex justify-content-between mb-2">
                      <span className="text-muted">Technician</span>
                      <span className="fw-semibold">{issue.workOrder.technicianName}</span>
                    </div>
                    <div className="d-flex justify-content-between mb-2">
                      <span className="text-muted">Assigned By</span>
                      <span className="fw-medium">{issue.workOrder.assignedByName}</span>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span className="text-muted d-inline-flex align-items-center gap-1">
                        <Calendar size={13} /> Target Due
                      </span>
                      <span className="fw-semibold">
                        {issue.workOrder.dueAt ? formatDateTime(issue.workOrder.dueAt) : 'Not set'}
                      </span>
                    </div>
                    {user?.role === 'TECHNICIAN' && (
                      <Link
                        to={`/technician/work-orders/${issue.workOrder.id}`}
                        className="btn-aqua btn-sm w-100 mt-3"
                      >
                        Open Technician Job View
                      </Link>
                    )}
                  </div>
                </div>
              )}

              {isCoordinator && (
                <>
                  <AuthenticityPanel
                    issueId={issue.id}
                    markedFake={Boolean(issue.markedFake)}
                    onToggleFlag={handleToggleFake}
                    toggling={actionBusy}
                  />

                  {/* Triage Panel */}
                  <div className="aqua-card-static">
                    <div className="aqua-card-header">
                      <h6 className="mb-0 fw-bold">Coordinator Triage</h6>
                    </div>
                    <div className="aqua-card-body">
                      <form onSubmit={handleTriage}>
                        <div className="mb-3">
                          <label className="form-label-aqua">Priority</label>
                          <select
                            className="form-select form-select-sm"
                            value={triagePriority}
                            onChange={(e) => setTriagePriority(e.target.value)}
                          >
                            {PRIORITIES.map((p) => (
                              <option key={p} value={p}>{formatEnumLabel(p)}</option>
                            ))}
                          </select>
                        </div>
                        <div className="mb-3">
                          <label className="form-label-aqua">Status</label>
                          <select
                            className="form-select form-select-sm"
                            value={triageStatus}
                            onChange={(e) => setTriageStatus(e.target.value)}
                          >
                            {ISSUE_STATUSES.map((s) => (
                              <option key={s} value={s}>{formatEnumLabel(s)}</option>
                            ))}
                          </select>
                        </div>
                        <div className="mb-3">
                          <label className="form-label-aqua">Triage Notes</label>
                          <textarea
                            rows={2}
                            className="form-control form-control-sm"
                            placeholder="Optional coordinator review note..."
                            value={triageNotes}
                            onChange={(e) => setTriageNotes(e.target.value)}
                          />
                        </div>
                        <button type="submit" disabled={actionBusy} className="btn-aqua btn-sm w-100">
                          Save Triage Update
                        </button>
                      </form>

                      {issue.status === 'RESOLVED' && (
                        <div className="d-flex gap-2 mt-3 pt-3 border-top">
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => handleVerify(true)}
                            className="btn btn-sm btn-outline-success flex-grow-1"
                          >
                            Verify Closed
                          </button>
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => handleVerify(false)}
                            className="btn btn-sm btn-outline-danger flex-grow-1"
                          >
                            Reopen
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Assign Technician */}
                  {!issue.workOrder && issue.status !== 'DUPLICATE' && issue.status !== 'RESOLVED' && (
                    <div className="aqua-card-static">
                      <div className="aqua-card-header">
                        <h6 className="mb-0 fw-bold">Assign Technician</h6>
                      </div>
                      <div className="aqua-card-body">
                        <form onSubmit={handleAssign}>
                          <div className="mb-3">
                            <label className="form-label-aqua">Field Technician</label>
                            <select
                              className="form-select form-select-sm"
                              value={assignTechId}
                              onChange={(e) => setAssignTechId(e.target.value)}
                              required
                            >
                              <option value="">Select technician...</option>
                              {technicians.map((t) => (
                                <option key={t.id} value={t.id} disabled={!t.isAvailable}>
                                  {t.name} ({t.isAvailable ? 'AVAILABLE' : 'BUSY'}) — {t.pending || 0} pending
                                </option>
                              ))}
                            </select>
                            {technicians.length === 0 && (
                              <div className="form-text text-warning">
                                No technician accounts found. Ask Admin to provision one.
                              </div>
                            )}
                          </div>
                          <div className="mb-3">
                            <label className="form-label-aqua">Target Completion Date</label>
                            <input
                              type="datetime-local"
                              className="form-control form-control-sm"
                              value={assignDueAt}
                              onChange={(e) => setAssignDueAt(e.target.value)}
                            />
                          </div>
                          <div className="mb-3">
                            <label className="form-label-aqua">Dispatch Notes</label>
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="Optional field instructions..."
                              value={assignNotes}
                              onChange={(e) => setAssignNotes(e.target.value)}
                            />
                          </div>
                          <button type="submit" disabled={actionBusy} className="btn-aqua btn-sm w-100">
                            Dispatch Technician
                          </button>
                        </form>
                      </div>
                    </div>
                  )}

                  {/* Potential Duplicates */}
                  {issue.status !== 'DUPLICATE' && (
                    <div className="aqua-card-static">
                      <div className="aqua-card-header">
                        <div className="d-flex align-items-center gap-2">
                          <GitMerge size={17} color="#0d8a93" />
                          <h6 className="mb-0 fw-bold">Potential Duplicates (300m)</h6>
                        </div>
                      </div>
                      <div className="aqua-card-body">
                        {dupCandidates.length === 0 ? (
                          <div className="small text-muted">
                            No matching same-category candidates found within 300 meters.
                          </div>
                        ) : (
                          <div className="d-flex flex-column gap-2">
                            {dupCandidates.map((cand) => (
                              <div key={cand.id} className="p-2 px-3 rounded-3 border bg-light small">
                                <div className="fw-bold text-dark">
                                  #{cand.id} &middot; {formatEnumLabel(cand.category)}
                                </div>
                                <div className="text-muted text-truncate mb-2">{cand.address}</div>
                                <div className="d-flex gap-2">
                                  <button
                                    type="button"
                                    disabled={actionBusy}
                                    onClick={() => handleLinkDuplicate(cand.id)}
                                    className="btn btn-sm btn-outline-primary py-0 px-2"
                                    style={{ fontSize: 12 }}
                                  >
                                    Link as Duplicate of #{cand.id}
                                  </button>
                                  <Link
                                    to={`/issues/${cand.id}`}
                                    className="small text-decoration-none align-self-center"
                                  >
                                    Open
                                  </Link>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </>
      ) : null}
    </AppLayout>
  );
}
