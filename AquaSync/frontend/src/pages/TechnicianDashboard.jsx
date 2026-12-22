import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  RefreshCw,
  SearchCheck,
  Wrench,
  Clock,
  ArrowRight,
} from 'lucide-react';
import AppLayout from '../components/AppLayout';
import { EmptyState, ErrorAlert, LoadingState, StatCard } from '../components/CommonUI';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import { technicianApi } from '../api/services';
import { extractErrorMessage } from '../api/client';
import { formatDateTime, formatEnumLabel } from '../utils/format';

const TABS = [
  { key: 'ALL', label: 'All Tasks' },
  { key: 'ACCEPTED', label: 'Accepted' },
  { key: 'INSPECTING', label: 'Inspecting' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'RESOLVED', label: 'Resolved' },
];

export default function TechnicianDashboard() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('ALL');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await technicianApi.getWorkOrders();
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load your assigned work orders.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const counts = useMemo(
    () => ({
      total: orders.length,
      accepted: orders.filter((o) => o.status === 'ACCEPTED').length,
      inspecting: orders.filter((o) => o.status === 'INSPECTING').length,
      inProgress: orders.filter((o) => o.status === 'IN_PROGRESS').length,
      resolved: orders.filter((o) => o.status === 'RESOLVED').length,
    }),
    [orders]
  );

  const visible = tab === 'ALL' ? orders : orders.filter((o) => o.status === tab);

  return (
    <AppLayout
      title="Technician Workspace"
      subtitle="View assigned work orders, update inspection status, and submit resolution evidence"
      actions={
        <button type="button" onClick={load} className="btn-aqua-outline btn-sm">
          <RefreshCw size={15} /> Refresh
        </button>
      }
    >
      <ErrorAlert message={error} onRetry={load} />

      {loading ? (
        <LoadingState message="Loading your assigned jobs..." />
      ) : (
        <>
          <div className="row g-3 mb-4">
            <div className="col-6 col-xl">
              <StatCard label="Assigned" value={counts.total} icon={ClipboardList} iconBg="#e0f7fa" iconColor="#0b6e75" />
            </div>
            <div className="col-6 col-xl">
              <StatCard label="Accepted" value={counts.accepted} icon={Clock} iconBg="#ede9fe" iconColor="#6d28d9" />
            </div>
            <div className="col-6 col-xl">
              <StatCard label="Inspecting" value={counts.inspecting} icon={SearchCheck} iconBg="#fef3c7" iconColor="#92400e" />
            </div>
            <div className="col-6 col-xl">
              <StatCard label="In Progress" value={counts.inProgress} icon={Wrench} iconBg="#ffedd5" iconColor="#c2410c" />
            </div>
            <div className="col-12 col-xl">
              <StatCard label="Resolved" value={counts.resolved} icon={CheckCircle2} iconBg="#d1fae5" iconColor="#059669" />
            </div>
          </div>

          <div className="aqua-card-static">
            <div className="aqua-card-header">
              <div className="d-flex flex-wrap gap-2">
                {TABS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setTab(t.key)}
                    className={`filter-pill ${tab === t.key ? 'active' : ''}`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {visible.length === 0 ? (
              <EmptyState
                icon={Wrench}
                title="No work orders in this view"
                description="Only work orders specifically assigned to your account appear here."
              />
            ) : (
              <div className="p-3 p-md-4 row g-3">
                {visible.map((wo) => (
                  <div className="col-md-6 col-xl-4" key={wo.workOrderId}>
                    <div className="aqua-card h-100 p-4 d-flex flex-column">
                      <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                        <span className="fw-bold small text-muted">
                          WO #{wo.workOrderId} &middot; Issue #{wo.issueId}
                        </span>
                        <PriorityBadge priority={wo.priority} />
                      </div>
                      <h6 className="fw-bold text-dark mb-1">{formatEnumLabel(wo.category)}</h6>
                      <p className="small text-secondary mb-3 text-truncate">{wo.address}</p>

                      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 small mb-3">
                        <StatusBadge status={wo.status} />
                        <span className="text-muted d-inline-flex align-items-center gap-1">
                          <Calendar size={13} />
                          {wo.dueAt ? formatDateTime(wo.dueAt) : 'No due date'}
                        </span>
                      </div>

                      <div className="mt-auto pt-3 border-top">
                        <Link
                          to={`/technician/work-orders/${wo.workOrderId}`}
                          className="btn-aqua btn-sm w-100"
                        >
                          {wo.status === 'RESOLVED' ? 'View Completed Job' : 'Open Job & Update'}
                          <ArrowRight size={15} />
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </AppLayout>
  );
}
