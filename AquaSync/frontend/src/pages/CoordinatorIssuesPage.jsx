import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  GitMerge,
  Search,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import AppLayout from '../components/AppLayout';
import { EmptyState, ErrorAlert, LoadingState } from '../components/CommonUI';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import { issuesApi } from '../api/services';
import { extractErrorMessage } from '../api/client';
import {
  ISSUE_CATEGORIES,
  ISSUE_STATUSES,
  PRIORITIES,
  formatDateTime,
  formatEnumLabel,
} from '../utils/format';

export default function CoordinatorIssuesPage() {
  const [data, setData] = useState({ content: [], totalElements: 0, totalPages: 0, page: 0, size: 10 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [sortBy, setSortBy] = useState('priorityScore');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(0);

  const load = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await issuesApi.search({
        ...(q.trim() ? { q: q.trim() } : {}),
        ...(category ? { category } : {}),
        ...(status ? { status } : {}),
        ...(priority ? { priority } : {}),
        ...(flaggedOnly ? { markedFake: true } : {}),
        sortBy,
        sortDir,
        page: targetPage,
        size: 10,
      });
      setData(res);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load issues.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      load(page);
    }, 250);
    return () => clearTimeout(timer);
  }, [q, category, status, priority, flaggedOnly, sortBy, sortDir, page]);

  const handleReset = () => {
    setQ('');
    setCategory('');
    setStatus('');
    setPriority('');
    setFlaggedOnly(false);
    setSortBy('priorityScore');
    setSortDir('desc');
    setPage(0);
  };

  return (
    <AppLayout
      title="Issue Management"
      subtitle="Search, filter, prioritize, review duplicates, and dispatch field technicians"
      actions={
        <button type="button" onClick={() => load(page)} className="btn-aqua-outline btn-sm">
          <RefreshCw size={15} /> Refresh
        </button>
      }
    >
      <ErrorAlert message={error} onRetry={() => load(page)} />

      {/* Filters */}
      <div className="aqua-card-static mb-4">
        <div className="aqua-card-body">
          <div className="row g-2 align-items-end">
            <div className="col-12 col-lg-3">
              <label className="form-label-aqua small mb-1">Search ID, Address, or Description</label>
              <div className="input-group input-group-sm">
                <span className="input-group-text bg-light border-end-0">
                  <Search size={15} color="#64748b" />
                </span>
                <input
                  type="text"
                  className="form-control border-start-0"
                  placeholder="Search..."
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    setPage(0);
                  }}
                />
              </div>
            </div>
            <div className="col-6 col-md-3 col-lg-2">
              <label className="form-label-aqua small mb-1">Category</label>
              <select
                className="form-select form-select-sm"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(0);
                }}
              >
                <option value="">All</option>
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
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(0);
                }}
              >
                <option value="">All</option>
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
                onChange={(e) => {
                  setPriority(e.target.value);
                  setPage(0);
                }}
              >
                <option value="">All</option>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{formatEnumLabel(p)}</option>
                ))}
              </select>
            </div>
            <div className="col-6 col-md-3 col-lg-3">
              <label className="form-label-aqua small mb-1">Sort By</label>
              <div className="d-flex gap-1">
                <select
                  className="form-select form-select-sm"
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value);
                    setPage(0);
                  }}
                >
                  <option value="priorityScore">Priority Score</option>
                  <option value="createdAt">Reported Date</option>
                  <option value="updatedAt">Last Updated</option>
                </select>
                <select
                  className="form-select form-select-sm"
                  style={{ maxWidth: 96 }}
                  value={sortDir}
                  onChange={(e) => setSortDir(e.target.value)}
                >
                  <option value="desc">Desc</option>
                  <option value="asc">Asc</option>
                </select>
              </div>
            </div>
          </div>

          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3 pt-2 border-top">
            <div className="form-check mb-0">
              <input
                className="form-check-input"
                type="checkbox"
                id="flaggedOnly"
                checked={flaggedOnly}
                onChange={(e) => {
                  setFlaggedOnly(e.target.checked);
                  setPage(0);
                }}
              />
              <label className="form-check-label small fw-medium text-secondary" htmlFor="flaggedOnly">
                Show only flagged reports (manual review)
              </label>
            </div>
            <div className="d-flex align-items-center gap-3 small">
              <span className="text-muted">
                <strong>{data.totalElements}</strong> total matching issue{data.totalElements === 1 ? '' : 's'}
              </span>
              <button type="button" onClick={handleReset} className="btn btn-sm btn-link p-0 text-decoration-none">
                Reset filters
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="aqua-card-static">
        {loading ? (
          <LoadingState message="Loading issues..." />
        ) : data.content.length === 0 ? (
          <EmptyState
            title="No issues match your criteria"
            description="Try adjusting your search query or clearing active filters."
          />
        ) : (
          <>
            <div className="table-responsive">
              <table className="aqua-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Category</th>
                    <th>Address</th>
                    <th>Reporter</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Technician</th>
                    <th>Reported</th>
                    <th className="text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.content.map((issue) => (
                    <tr key={issue.id}>
                      <td>
                        <div className="d-flex align-items-center gap-1">
                          <span className="fw-bold">#{issue.id}</span>
                          {issue.markedFake && (
                            <AlertTriangle size={14} color="#dc2626" title="Flagged for review" />
                          )}
                          {issue.duplicateOfId && (
                            <GitMerge size={14} color="#64748b" title={`Duplicate of #${issue.duplicateOfId}`} />
                          )}
                        </div>
                      </td>
                      <td>{formatEnumLabel(issue.category)}</td>
                      <td style={{ maxWidth: 185 }} className="text-truncate">
                        {issue.address}
                      </td>
                      <td className="small text-secondary">{issue.reporterName || '—'}</td>
                      <td>
                        <PriorityBadge priority={issue.priority} score={issue.priorityScore} />
                      </td>
                      <td>
                        <StatusBadge status={issue.status} />
                      </td>
                      <td className="small text-secondary">
                        {issue.workOrder?.technicianName || (
                          <span className="text-muted">Unassigned</span>
                        )}
                      </td>
                      <td className="small text-muted text-nowrap">
                        {formatDateTime(issue.createdAt)}
                      </td>
                      <td className="text-end">
                        <Link
                          to={`/issues/${issue.id}`}
                          className="btn-aqua-outline btn-sm py-1 px-3"
                        >
                          Manage
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {data.totalPages > 1 && (
              <div className="px-4 py-3 border-top d-flex align-items-center justify-content-between">
                <span className="small text-muted">
                  Page <strong>{data.page + 1}</strong> of <strong>{data.totalPages}</strong>
                </span>
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    disabled={data.first}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    className="btn-aqua-outline btn-sm py-1"
                  >
                    <ChevronLeft size={15} /> Prev
                  </button>
                  <button
                    type="button"
                    disabled={data.last}
                    onClick={() => setPage((p) => p + 1)}
                    className="btn-aqua-outline btn-sm py-1"
                  >
                    Next <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
