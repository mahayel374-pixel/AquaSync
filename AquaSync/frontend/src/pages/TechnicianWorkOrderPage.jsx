import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Camera,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Wrench,
} from 'lucide-react';
import AppLayout from '../components/AppLayout';
import IssueMap from '../components/IssueMap';
import { ErrorAlert, LoadingState } from '../components/CommonUI';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import { technicianApi } from '../api/services';
import { extractErrorMessage, resolveMediaUrl } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatDateTime, formatEnumLabel } from '../utils/format';

const FLOW = ['ACCEPTED', 'INSPECTING', 'IN_PROGRESS', 'RESOLVED'];

export default function TechnicianWorkOrderPage() {
  const { id } = useParams();
  const toast = useToast();

  const [wo, setWo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [updating, setUpdating] = useState(false);

  // Resolution state
  const [repairNotes, setRepairNotes] = useState('');
  const [evidenceFile, setEvidenceFile] = useState(null);
  const [evidencePreview, setEvidencePreview] = useState(null);
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [resolving, setResolving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await technicianApi.getWorkOrderById(id);
      setWo(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load work order.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleStatusChange = async (nextStatus) => {
    setUpdating(true);
    try {
      const updated = await technicianApi.updateStatus(id, {
        status: nextStatus,
        note: statusNote.trim() || `Status changed to ${formatEnumLabel(nextStatus)}`,
      });
      setWo(updated);
      setStatusNote('');
      toast.success(`Work order updated to ${formatEnumLabel(nextStatus)}.`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Status update failed.'));
    } finally {
      setUpdating(false);
    }
  };

  const handleEvidenceFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file (JPG, PNG, WEBP, GIF).');
      return;
    }
    setEvidenceFile(file);
    setEvidencePreview(URL.createObjectURL(file));
  };

  const handleResolveSubmit = async (e) => {
    e.preventDefault();
    if (repairNotes.trim().length < 5) {
      toast.warning('Please enter detailed repair notes (at least 5 characters).');
      return;
    }
    if (!evidenceFile && !evidenceUrl.trim()) {
      toast.warning('Please upload an after-repair photo or provide an evidence photo URL.');
      return;
    }

    setResolving(true);
    try {
      let finalEvidenceUrl = evidenceUrl.trim();
      if (evidenceFile) {
        const uploaded = await technicianApi.uploadEvidence(id, evidenceFile);
        finalEvidenceUrl = uploaded.evidenceUrl;
      }

      const resolved = await technicianApi.resolveWorkOrder(id, {
        repairNotes: repairNotes.trim(),
        evidenceUrl: finalEvidenceUrl,
      });
      setWo(resolved);
      toast.success('Work order resolved and evidence submitted!');
      setEvidenceFile(null);
      setEvidencePreview(null);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not submit resolution.'));
    } finally {
      setResolving(false);
    }
  };

  const currentIdx = wo ? FLOW.indexOf(wo.status) : -1;
  const canMoveToInspecting = wo?.status === 'ACCEPTED' || wo?.status === 'REOPENED';
  const canMoveToInProgress = wo?.status === 'INSPECTING';
  const canResolve = wo?.status === 'INSPECTING' || wo?.status === 'IN_PROGRESS';

  return (
    <AppLayout
      title={wo ? `Work Order #${wo.workOrderId} — ${formatEnumLabel(wo.category)}` : 'Work Order'}
      subtitle={wo?.address || 'Field inspection and repair workflow'}
      actions={
        <Link to="/technician/dashboard" className="btn-aqua-outline btn-sm">
          <ArrowLeft size={15} /> Back to Jobs
        </Link>
      }
    >
      <ErrorAlert message={error} onRetry={load} />

      {loading ? (
        <LoadingState message="Loading work order details..." />
      ) : wo ? (
        <>
          {/* Workflow Stepper */}
          <div className="aqua-card-static p-3 p-md-4 mb-4">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <div className="small fw-bold text-uppercase text-muted" style={{ letterSpacing: '0.06em' }}>
                Required Repair Workflow
              </div>
              <div className="d-flex align-items-center gap-2">
                <PriorityBadge priority={wo.priority} score={wo.priorityScore} />
                <StatusBadge status={wo.status} />
              </div>
            </div>
            <div className="d-flex flex-wrap gap-2">
              {FLOW.map((step, idx) => {
                const state = idx < currentIdx ? 'done' : idx === currentIdx ? 'current' : '';
                return (
                  <div key={step} className={`step-pill ${state}`}>
                    {idx < currentIdx ? <CheckCircle2 size={14} /> : <span>{idx + 1}.</span>}
                    {formatEnumLabel(step)}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="row g-4">
            {/* Left column */}
            <div className="col-lg-7">
              <div className="aqua-card-static mb-4">
                <div className="aqua-card-header">
                  <h6 className="mb-0 fw-bold">Issue Summary (#{wo.issueId})</h6>
                  <Link
                    to={`/issues/${wo.issueId}`}
                    className="small fw-semibold text-decoration-none"
                    style={{ color: '#0d8a93' }}
                  >
                    Full Timeline &rarr;
                  </Link>
                </div>
                <div className="aqua-card-body">
                  <p className="text-secondary small mb-3" style={{ lineHeight: 1.6 }}>
                    {wo.description}
                  </p>
                  <div className="row g-3 small">
                    <div className="col-sm-6">
                      <div className="text-muted">Reported By</div>
                      <div className="fw-semibold">{wo.reporterName || 'Resident'}</div>
                    </div>
                    <div className="col-sm-6">
                      <div className="text-muted">Severity / Zone</div>
                      <div className="fw-semibold">
                        {formatEnumLabel(wo.estimatedSeverity)} &middot; {formatEnumLabel(wo.affectedZone)}
                      </div>
                    </div>
                    <div className="col-sm-6">
                      <div className="text-muted d-inline-flex align-items-center gap-1">
                        <Calendar size={13} /> Target Due Date
                      </div>
                      <div className="fw-semibold">{wo.dueAt ? formatDateTime(wo.dueAt) : 'Not set'}</div>
                    </div>
                    <div className="col-sm-6">
                      <div className="text-muted">Critical Facility</div>
                      <div className="fw-semibold">
                        {wo.nearCriticalFacility
                          ? `Yes (${wo.criticalFacilityType || 'Critical site'})`
                          : 'No'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {wo.photoUrl && (
                <div className="aqua-card-static mb-4">
                  <div className="aqua-card-header">
                    <h6 className="mb-0 fw-bold">Reported Issue Photo</h6>
                  </div>
                  <div className="aqua-card-body">
                    <img
                      src={resolveMediaUrl(wo.photoUrl)}
                      alt="Reported water issue"
                      className="img-fluid rounded-3 border w-100"
                      style={{ maxHeight: 300, objectFit: 'cover' }}
                    />
                  </div>
                </div>
              )}

              <div className="aqua-card-static">
                <div className="aqua-card-header">
                  <div className="d-flex align-items-center gap-2">
                    <MapPin size={18} color="#0d8a93" />
                    <h6 className="mb-0 fw-bold">Site Location</h6>
                  </div>
                  <a
                    href={wo.googleMapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-aqua-outline btn-sm py-1"
                  >
                    Open Directions <ExternalLink size={13} />
                  </a>
                </div>
                <div className="aqua-card-body">
                  <div className="small text-secondary mb-2">{wo.address}</div>
                  <IssueMap
                    pins={[
                      {
                        id: wo.issueId,
                        latitude: wo.latitude,
                        longitude: wo.longitude,
                        priority: wo.priority,
                        status: wo.status,
                        category: wo.category,
                        address: wo.address,
                      },
                    ]}
                    center={[Number(wo.latitude), Number(wo.longitude)]}
                    zoom={16}
                    height={260}
                    showPopups={false}
                  />
                </div>
              </div>
            </div>

            {/* Right column: Status controls & Resolution form */}
            <div className="col-lg-5 d-flex flex-column gap-4">
              {wo.status !== 'RESOLVED' && (
                <div className="aqua-card-static">
                  <div className="aqua-card-header">
                    <div className="d-flex align-items-center gap-2">
                      <Wrench size={18} color="#0d8a93" />
                      <h6 className="mb-0 fw-bold">Update Repair Progress</h6>
                    </div>
                  </div>
                  <div className="aqua-card-body">
                    <div className="mb-3">
                      <label className="form-label-aqua">Inspection / Progress Note</label>
                      <textarea
                        rows={2}
                        className="form-control form-control-sm"
                        placeholder="Add site inspection observations or parts needed..."
                        value={statusNote}
                        onChange={(e) => setStatusNote(e.target.value)}
                      />
                    </div>
                    <div className="d-grid gap-2">
                      {canMoveToInspecting && (
                        <button
                          type="button"
                          disabled={updating}
                          onClick={() => handleStatusChange('INSPECTING')}
                          className="btn-aqua"
                        >
                          {updating ? 'Updating...' : 'Start Site Inspection'}
                        </button>
                      )}
                      {canMoveToInProgress && (
                        <button
                          type="button"
                          disabled={updating}
                          onClick={() => handleStatusChange('IN_PROGRESS')}
                          className="btn-aqua"
                        >
                          {updating ? 'Updating...' : 'Move to In Progress'}
                        </button>
                      )}
                      {!canMoveToInspecting && !canMoveToInProgress && (
                        <div className="small text-muted">
                          Currently <strong>In Progress</strong>. Submit repair notes and completion
                          evidence below to resolve this work order.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {wo.resolution ? (
                <div className="aqua-card-static border-success-subtle">
                  <div className="aqua-card-header" style={{ background: '#ecfdf5' }}>
                    <div className="d-flex align-items-center gap-2">
                      <CheckCircle2 size={18} color="#059669" />
                      <h6 className="mb-0 fw-bold text-success-emphasis">Completed Resolution</h6>
                    </div>
                  </div>
                  <div className="aqua-card-body">
                    <div className="small text-muted mb-1">
                      Resolved on {formatDateTime(wo.resolution.resolvedAt)}
                    </div>
                    <p className="small text-dark mb-3">{wo.resolution.repairNotes}</p>
                    {wo.resolution.evidenceUrl && (
                      <>
                        <img
                          src={resolveMediaUrl(wo.resolution.evidenceUrl)}
                          alt="After repair evidence"
                          className="img-fluid rounded-3 border mb-2 w-100"
                          style={{ maxHeight: 220, objectFit: 'cover' }}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                        <a
                          href={resolveMediaUrl(wo.resolution.evidenceUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-aqua-outline btn-sm w-100"
                        >
                          Open Evidence Photo <ExternalLink size={13} />
                        </a>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div className="aqua-card-static">
                  <div className="aqua-card-header">
                    <div className="d-flex align-items-center gap-2">
                      <CheckCircle2 size={18} color="#059669" />
                      <h6 className="mb-0 fw-bold">Submit Resolution &amp; Evidence</h6>
                    </div>
                  </div>
                  <div className="aqua-card-body">
                    {!canResolve && (
                      <div className="alert alert-warning py-2 px-3 small border-0 mb-3">
                        Start inspection first before submitting completion evidence.
                      </div>
                    )}
                    <form onSubmit={handleResolveSubmit}>
                      <div className="mb-3">
                        <label className="form-label-aqua">Repair Notes *</label>
                        <textarea
                          rows={3}
                          className="form-control form-control-sm"
                          placeholder="Describe the repair performed, replaced parts, and pressure verification..."
                          value={repairNotes}
                          onChange={(e) => setRepairNotes(e.target.value)}
                          disabled={!canResolve}
                          required
                        />
                      </div>

                      <div className="mb-3">
                        <label className="form-label-aqua">After-Repair Evidence Photo *</label>
                        <label
                          htmlFor="evidence-photo-input"
                          className={`d-flex flex-column align-items-center justify-content-center p-3 rounded-3 border border-2 ${
                            !canResolve ? 'opacity-50' : ''
                          }`}
                          style={{
                            borderStyle: 'dashed',
                            borderColor: '#cbd5e1',
                            background: '#f8fbfd',
                            cursor: canResolve ? 'pointer' : 'not-allowed',
                          }}
                        >
                          {evidencePreview ? (
                            <img
                              src={evidencePreview}
                              alt="Evidence preview"
                              className="img-fluid rounded-2 mb-1"
                              style={{ maxHeight: 150, objectFit: 'cover' }}
                            />
                          ) : (
                            <>
                              <Camera size={24} color="#0d8a93" className="mb-1" />
                              <span className="small fw-semibold">Upload completion photo</span>
                              <span className="text-muted" style={{ fontSize: 11.5 }}>
                                JPG, PNG, WEBP, GIF (max 10 MB)
                              </span>
                            </>
                          )}
                          {evidenceFile && (
                            <span className="small text-success fw-medium mt-1">{evidenceFile.name}</span>
                          )}
                        </label>
                        <input
                          id="evidence-photo-input"
                          type="file"
                          accept="image/*"
                          className="d-none"
                          disabled={!canResolve}
                          onChange={handleEvidenceFileChange}
                        />
                      </div>

                      <div className="mb-3">
                        <label className="form-label-aqua small text-muted">
                          Or paste evidence image URL (if not uploading a file)
                        </label>
                        <input
                          type="url"
                          className="form-control form-control-sm"
                          placeholder="https://..."
                          value={evidenceUrl}
                          disabled={!canResolve || Boolean(evidenceFile)}
                          onChange={(e) => setEvidenceUrl(e.target.value)}
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={!canResolve || resolving}
                        className="btn-aqua w-100"
                      >
                        {resolving ? 'Submitting Resolution...' : 'Mark Resolved with Evidence'}
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      ) : null}
    </AppLayout>
  );
}
