import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Filter, Info, MapPin, RefreshCw } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import IssueMap from '../components/IssueMap';
import { ErrorAlert, LoadingState } from '../components/CommonUI';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import { issuesApi } from '../api/services';
import { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  ISSUE_CATEGORIES,
  ISSUE_STATUSES,
  PRIORITIES,
  formatEnumLabel,
  getPriorityColor,
  getStatusColor,
} from '../utils/format';

export default function GeoTrackPage() {
  const { user } = useAuth();
  const canViewAll = user?.role === 'COORDINATOR' || user?.role === 'ADMIN';
  const [pins, setPins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [colorBy, setColorBy] = useState('priority');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await issuesApi.getMapPins();
      setPins(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load map pins.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(
    () =>
      pins.filter((p) => {
        if (category && p.category !== category) return false;
        if (status && p.status !== status) return false;
        if (priority && p.priority !== priority) return false;
        return true;
      }),
    [pins, category, status, priority]
  );

  const legendItems =
    colorBy === 'priority'
      ? PRIORITIES.map((p) => ({ label: formatEnumLabel(p), color: getPriorityColor(p) }))
      : ISSUE_STATUSES.map((s) => ({ label: formatEnumLabel(s), color: getStatusColor(s) }));

  return (
    <AppLayout
      title="GeoTrack — Interactive Map"
      subtitle="Explore reported public water-loss locations across OpenStreetMap"
      actions={
        <button type="button" onClick={load} className="btn-aqua-outline btn-sm">
          <RefreshCw size={15} /> Refresh
        </button>
      }
    >
      <ErrorAlert message={error} onRetry={load} />

      <div className="aqua-card-static mb-4">
        <div className="aqua-card-body py-3">
          <div className="row g-2 align-items-end">
            <div className="col-6 col-md-3 col-lg-2">
              <label className="form-label-aqua small mb-1">Color Markers By</label>
              <select
                className="form-select form-select-sm"
                value={colorBy}
                onChange={(e) => setColorBy(e.target.value)}
              >
                <option value="priority">Priority</option>
                <option value="status">Status</option>
              </select>
            </div>
            <div className="col-6 col-md-3 col-lg-2">
              <label className="form-label-aqua small mb-1">Category</label>
              <select
                className="form-select form-select-sm"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">All Categories</option>
                {ISSUE_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
            <div className="col-6 col-md-3 col-lg-2">
              <label className="form-label-aqua small mb-1">Status</label>
              <select
                className="form-select form-select-sm"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="">All Statuses</option>
                {ISSUE_STATUSES.map((s) => (
                  <option key={s} value={s}>{formatEnumLabel(s)}</option>
                ))}
              </select>
            </div>
            <div className="col-6 col-md-3 col-lg-2">
              <label className="form-label-aqua small mb-1">Priority</label>
              <select
                className="form-select form-select-sm"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="">All Priorities</option>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{formatEnumLabel(p)}</option>
                ))}
              </select>
            </div>
            <div className="col-12 col-lg-4 d-flex flex-wrap align-items-center justify-content-lg-end gap-2 pt-2">
              <span className="small text-muted fw-medium d-inline-flex align-items-center gap-1">
                <Filter size={14} /> Showing <strong>{filtered.length}</strong> of {pins.length} pins
              </span>
              {(category || status || priority) && (
                <button
                  type="button"
                  onClick={() => {
                    setCategory('');
                    setStatus('');
                    setPriority('');
                  }}
                  className="btn btn-sm btn-link p-0 text-decoration-none"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-3 mt-3 pt-2 border-top">
            {legendItems.map((item) => (
              <span key={item.label} className="small d-inline-flex align-items-center gap-1 text-secondary">
                <span
                  style={{
                    width: 11,
                    height: 11,
                    borderRadius: '50%',
                    background: item.color,
                    display: 'inline-block',
                  }}
                />
                {item.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="aqua-card-static p-2">
            {loading ? (
              <LoadingState message="Loading map markers..." />
            ) : (
              <IssueMap pins={filtered} height={540} colorBy={colorBy} zoom={12} showDetailsLink={canViewAll} />
            )}
          </div>
          <div className="d-flex align-items-start gap-2 mt-2 text-muted" style={{ fontSize: 12 }}>
            <Info size={14} className="flex-shrink-0 mt-1" />
            <span>
              GPS coordinates identify the reported location only and do not independently prove
              a report is genuine. Continuous technician tracking is intentionally not enabled.
            </span>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="aqua-card-static" style={{ maxHeight: 560, display: 'flex', flexDirection: 'column' }}>
            <div className="aqua-card-header">
              <div className="d-flex align-items-center gap-2">
                <MapPin size={17} color="#0d8a93" />
                <h6 className="mb-0 fw-bold">Mapped Issues ({filtered.length})</h6>
              </div>
            </div>
            <div className="overflow-auto p-3 d-flex flex-column gap-2" style={{ flex: 1 }}>
              {filtered.length === 0 ? (
                <div className="small text-muted text-center py-4">
                  No water issues match the selected filters.
                </div>
              ) : (
                filtered.map((pin) => {
                  const inner = (
                    <>
                      <div className="d-flex justify-content-between align-items-center gap-2 mb-1">
                        <span className="fw-bold small text-dark">
                          #{pin.id} &middot; {formatEnumLabel(pin.category)}
                        </span>
                        <PriorityBadge priority={pin.priority} />
                      </div>
                      <div className="small text-muted mb-2 text-truncate">{pin.address}</div>
                      <div className="d-flex justify-content-between align-items-center">
                        <StatusBadge status={pin.status} />
                        {canViewAll && (
                          <span className="small fw-semibold" style={{ color: '#0d8a93' }}>
                            Details &rarr;
                          </span>
                        )}
                      </div>
                    </>
                  );
                  return canViewAll ? (
                    <Link
                      key={pin.id}
                      to={`/issues/${pin.id}`}
                      className="text-decoration-none p-3 rounded-3 border bg-white"
                    >
                      {inner}
                    </Link>
                  ) : (
                    <div key={pin.id} className="p-3 rounded-3 border bg-white">
                      {inner}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
