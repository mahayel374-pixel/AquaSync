import React, { useEffect, useState } from 'react';
import { RefreshCw, UserCheck, Users, CheckCircle2, Clock } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import { EmptyState, ErrorAlert, LoadingState, StatCard } from '../components/CommonUI';
import { coordinatorApi } from '../api/services';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatEnumLabel, getInitials } from '../utils/format';

export default function CoordinatorTechniciansPage() {
  const toast = useToast();
  const [technicians, setTechnicians] = useState([]);
  const [openIssues, setOpenIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Quick assign modal state
  const [selectedTech, setSelectedTech] = useState(null);
  const [selectedIssueId, setSelectedIssueId] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [notes, setNotes] = useState('');
  const [assigning, setAssigning] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [techs, issues] = await Promise.all([
        coordinatorApi.getTechnicians(),
        coordinatorApi.getIssues('OPEN'),
      ]);
      setTechnicians(Array.isArray(techs) ? techs : []);
      setOpenIssues(Array.isArray(issues) ? issues : []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load technicians.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const availableCount = technicians.filter((t) => t.isAvailable).length;
  const busyCount = technicians.length - availableCount;

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!selectedTech || !selectedIssueId) {
      toast.warning('Please select an issue to assign.');
      return;
    }
    setAssigning(true);
    try {
      await coordinatorApi.assignTechnician(Number(selectedIssueId), {
        technicianId: selectedTech.id,
        dueAt: dueAt ? (dueAt.length === 16 ? `${dueAt}:00` : dueAt) : null,
        notes: notes.trim() || undefined,
      });
      toast.success(`Issue #${selectedIssueId} assigned to ${selectedTech.name}!`);
      setSelectedTech(null);
      setSelectedIssueId('');
      setDueAt('');
      setNotes('');
      await load();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to assign issue.'));
    } finally {
      setAssigning(false);
    }
  };

  return (
    <AppLayout
      title="Technician Management & Dispatch"
      subtitle="Monitor field technician availability, workloads, and assign open water issues"
      actions={
        <button type="button" onClick={load} className="btn-aqua-outline btn-sm">
          <RefreshCw size={15} /> Refresh
        </button>
      }
    >
      <ErrorAlert message={error} onRetry={load} />

      {loading ? (
        <LoadingState message="Loading technician roster..." />
      ) : (
        <>
          <div className="row g-3 mb-4">
            <div className="col-sm-4">
              <StatCard
                label="Total Technicians"
                value={technicians.length}
                icon={Users}
                iconBg="#e0f7fa"
                iconColor="#0b6e75"
              />
            </div>
            <div className="col-sm-4">
              <StatCard
                label="Available for Dispatch"
                value={availableCount}
                icon={CheckCircle2}
                iconBg="#d1fae5"
                iconColor="#059669"
              />
            </div>
            <div className="col-sm-4">
              <StatCard
                label="Currently Busy"
                value={busyCount}
                sub={`${openIssues.length} open issues awaiting dispatch`}
                icon={Clock}
                iconBg="#ffedd5"
                iconColor="#c2410c"
              />
            </div>
          </div>

          <div className="aqua-card-static">
            <div className="aqua-card-header">
              <h6 className="mb-0 fw-bold">Field Technician Roster</h6>
            </div>
            {technicians.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No technicians registered yet"
                description="Ask the System Administrator to create field technician (@aquasync.com) accounts."
              />
            ) : (
              <div className="table-responsive">
                <table className="aqua-table">
                  <thead>
                    <tr>
                      <th>Technician</th>
                      <th>Email</th>
                      <th>Availability</th>
                      <th className="text-center">Assigned</th>
                      <th className="text-center">Pending</th>
                      <th className="text-center">Completed</th>
                      <th className="text-end">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {technicians.map((tech) => (
                      <tr key={tech.id}>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <div className="avatar-circle" style={{ width: 34, height: 34, fontSize: 12 }}>
                              {getInitials(tech.name)}
                            </div>
                            <span className="fw-semibold text-dark">{tech.name}</span>
                          </div>
                        </td>
                        <td className="small text-secondary">{tech.email}</td>
                        <td>
                          <span
                            className={`status-badge ${
                              tech.isAvailable ? 'status-RESOLVED' : 'status-IN_PROGRESS'
                            }`}
                          >
                            {tech.isAvailable ? 'AVAILABLE' : 'BUSY'}
                          </span>
                        </td>
                        <td className="text-center fw-semibold">{tech.totalAssigned ?? 0}</td>
                        <td className="text-center fw-semibold text-warning">{tech.pending ?? 0}</td>
                        <td className="text-center fw-semibold text-success">{tech.totalResolved ?? 0}</td>
                        <td className="text-end">
                          <button
                            type="button"
                            disabled={!tech.isAvailable || openIssues.length === 0}
                            onClick={() => {
                              setSelectedTech(tech);
                              setSelectedIssueId(openIssues[0] ? String(openIssues[0].id) : '');
                            }}
                            className="btn-aqua btn-sm py-1 px-3"
                            title={
                              !tech.isAvailable
                                ? 'Technician is currently busy with an active work order'
                                : openIssues.length === 0
                                ? 'No open issues available to assign'
                                : 'Assign an open issue'
                            }
                          >
                            <UserCheck size={14} /> Assign Issue
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Assign Modal */}
          {selectedTech && (
            <div
              className="position-fixed inset-0 top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
              style={{ background: 'rgba(6, 24, 38, 0.55)', zIndex: 1100 }}
            >
              <div className="aqua-card-static w-100" style={{ maxWidth: 480 }}>
                <div className="aqua-card-header">
                  <h6 className="mb-0 fw-bold">Assign Issue to {selectedTech.name}</h6>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setSelectedTech(null)}
                    aria-label="Close"
                  />
                </div>
                <form onSubmit={handleAssignSubmit} className="aqua-card-body">
                  <div className="mb-3">
                    <label className="form-label-aqua">Select Open Issue *</label>
                    <select
                      className="form-select"
                      value={selectedIssueId}
                      onChange={(e) => setSelectedIssueId(e.target.value)}
                      required
                    >
                      <option value="">Choose an issue...</option>
                      {openIssues.map((i) => (
                        <option key={i.id} value={i.id}>
                          #{i.id} — {formatEnumLabel(i.category)} ({i.priority}) — {i.address}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="form-label-aqua">Target Completion Date</label>
                    <input
                      type="datetime-local"
                      className="form-control"
                      value={dueAt}
                      onChange={(e) => setDueAt(e.target.value)}
                    />
                  </div>

                  <div className="mb-4">
                    <label className="form-label-aqua">Dispatch Notes</label>
                    <textarea
                      rows={2}
                      className="form-control"
                      placeholder="Optional field instructions for the technician..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>

                  <div className="d-flex justify-content-end gap-2">
                    <button
                      type="button"
                      className="btn-aqua-outline"
                      onClick={() => setSelectedTech(null)}
                    >
                      Cancel
                    </button>
                    <button type="submit" disabled={assigning} className="btn-aqua">
                      {assigning ? 'Assigning...' : 'Confirm Dispatch'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </>
      )}
    </AppLayout>
  );
}
