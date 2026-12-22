import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertOctagon,
  CheckCircle2,
  ClipboardList,
  Clock,
  Droplets,
  Info,
  RefreshCw,
  Users,
  Wrench,
  TrendingUp,
  Star,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import AppLayout from '../components/AppLayout';
import { ErrorAlert, LoadingState, StatCard } from '../components/CommonUI';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import { analyticsApi } from '../api/services';
import { extractErrorMessage } from '../api/client';
import {
  formatDateTime,
  formatEnumLabel,
  formatLiters,
  getPriorityColor,
  getStatusColor,
} from '../utils/format';

export default function CoordinatorDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await analyticsApi.getServicePerformance();
      setData(res);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load service performance analytics.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const categoryData = data
    ? Object.entries(data.issuesByCategory || {}).map(([key, value]) => ({
        name: formatEnumLabel(key),
        count: value,
      }))
    : [];

  const statusData = data
    ? Object.entries(data.issuesByStatus || {})
        .filter(([, value]) => value > 0)
        .map(([key, value]) => ({
          name: formatEnumLabel(key),
          value,
          color: getStatusColor(key),
        }))
    : [];

  const priorityData = data
    ? Object.entries(data.issuesByPriority || {}).map(([key, value]) => ({
        name: formatEnumLabel(key),
        count: value,
        color: getPriorityColor(key),
      }))
    : [];

  return (
    <AppLayout
      title="Coordinator Control Panel"
      subtitle="Live service performance, dispatch status, and community water-loss analytics"
      actions={
        <div className="d-flex gap-2">
          <button type="button" onClick={load} className="btn-aqua-outline btn-sm">
            <RefreshCw size={15} /> Refresh
          </button>
          <Link to="/coordinator/issues" className="btn-aqua btn-sm">
            Manage Issues
          </Link>
        </div>
      }
    >
      <ErrorAlert message={error} onRetry={load} />

      {loading ? (
        <LoadingState message="Loading live analytics..." />
      ) : data ? (
        <>
          {/* KPI Row 1 */}
          <div className="row g-3 mb-3">
            <div className="col-sm-6 col-xl-3">
              <StatCard
                label="Total Reports"
                value={data.totalReports}
                sub={`${data.duplicateReports || 0} linked duplicates`}
                icon={ClipboardList}
                iconBg="#e0f7fa"
                iconColor="#0b6e75"
              />
            </div>
            <div className="col-sm-6 col-xl-3">
              <StatCard
                label="Pending Review"
                value={data.pendingReports}
                sub={`${data.flaggedReports || 0} flagged for review`}
                icon={Clock}
                iconBg="#e0f2fe"
                iconColor="#0369a1"
              />
            </div>
            <div className="col-sm-6 col-xl-3">
              <StatCard
                label="Critical & High Priority"
                value={data.criticalAndHighReports}
                sub="Priority score ≥ 60"
                icon={AlertOctagon}
                iconBg="#fee2e2"
                iconColor="#dc2626"
              />
            </div>
            <div className="col-sm-6 col-xl-3">
              <StatCard
                label="Resolved Issues"
                value={data.resolvedReports}
                sub={`${data.closureRatePercent || 0}% closure rate`}
                icon={CheckCircle2}
                iconBg="#d1fae5"
                iconColor="#059669"
              />
            </div>
          </div>

          {/* KPI Row 2 */}
          <div className="row g-3 mb-4">
            <div className="col-sm-6 col-xl-3">
              <StatCard
                label="Active Work Orders"
                value={data.activeWorkOrders}
                sub="Accepted / Inspecting / In Progress"
                icon={Wrench}
                iconBg="#ffedd5"
                iconColor="#c2410c"
              />
            </div>
            <div className="col-sm-6 col-xl-3">
              <StatCard
                label="Available Technicians"
                value={`${data.availableTechnicians} / ${data.totalTechnicians}`}
                sub={`${data.busyTechnicians} currently busy`}
                icon={Users}
                iconBg="#ecfdf5"
                iconColor="#059669"
              />
            </div>
            <div className="col-sm-6 col-xl-3">
              <StatCard
                label="Avg Response / Resolution"
                value={`${data.averageResolutionHours}h`}
                sub={`Avg assign: ${data.averageAssignmentHours}h`}
                icon={TrendingUp}
                iconBg="#ede9fe"
                iconColor="#6d28d9"
              />
            </div>
            <div className="col-sm-6 col-xl-3">
              <StatCard
                label="Est. Active Daily Loss"
                value={`~${formatLiters(data.estimatedActiveDailyLossLiters)}`}
                sub={data.averageFeedbackRating > 0 ? `Avg rating: ${data.averageFeedbackRating}/5 ★` : 'Rule-based estimate'}
                icon={data.averageFeedbackRating > 0 ? Star : Droplets}
                iconBg="#fff7ed"
                iconColor="#ea580c"
              />
            </div>
          </div>

          {/* Charts Row 1 */}
          <div className="row g-4 mb-4">
            <div className="col-lg-7">
              <div className="aqua-card-static h-100">
                <div className="aqua-card-header">
                  <h6 className="mb-0 fw-bold">Issues by Category</h6>
                </div>
                <div className="aqua-card-body">
                  <div style={{ width: '100%', height: 290 }}>
                    <ResponsiveContainer>
                      <BarChart data={categoryData} margin={{ top: 10, right: 16, left: -12, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#edf2f7" />
                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 11, fill: '#4a6378' }}
                          interval={0}
                          angle={-15}
                          textAnchor="end"
                        />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#4a6378' }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#0d8a93" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-lg-5">
              <div className="aqua-card-static h-100">
                <div className="aqua-card-header">
                  <h6 className="mb-0 fw-bold">Issues by Status</h6>
                </div>
                <div className="aqua-card-body">
                  {statusData.length === 0 ? (
                    <div className="text-center text-muted small py-5">No issue data yet.</div>
                  ) : (
                    <div style={{ width: '100%', height: 290 }}>
                      <ResponsiveContainer>
                        <PieChart>
                          <Pie
                            data={statusData}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="48%"
                            innerRadius={58}
                            outerRadius={92}
                            paddingAngle={3}
                          >
                            {statusData.map((entry, idx) => (
                              <Cell key={idx} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Charts Row 2 */}
          <div className="row g-4 mb-4">
            <div className="col-lg-6">
              <div className="aqua-card-static h-100">
                <div className="aqua-card-header">
                  <h6 className="mb-0 fw-bold">Priority Distribution</h6>
                </div>
                <div className="aqua-card-body">
                  <div style={{ width: '100%', height: 250 }}>
                    <ResponsiveContainer>
                      <BarChart data={priorityData} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#edf2f7" />
                        <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#4a6378' }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#4a6378' }} />
                        <Tooltip />
                        <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                          {priorityData.map((entry, idx) => (
                            <Cell key={idx} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-lg-6">
              <div className="aqua-card-static h-100">
                <div className="aqua-card-header">
                  <h6 className="mb-0 fw-bold">Recurring Issue Locations</h6>
                </div>
                <div className="aqua-card-body">
                  {(!data.recurringLocations || data.recurringLocations.length === 0) ? (
                    <div className="small text-muted py-4 text-center">No recurring locations yet.</div>
                  ) : (
                    <div className="d-flex flex-column gap-3">
                      {data.recurringLocations.map((loc, idx) => {
                        const maxCount = data.recurringLocations[0]?.count || 1;
                        return (
                          <div key={idx}>
                            <div className="d-flex justify-content-between small mb-1 gap-2">
                              <span className="fw-medium text-dark text-truncate">{loc.address}</span>
                              <span className="fw-bold flex-shrink-0">{loc.count} reports</span>
                            </div>
                            <div className="progress" style={{ height: 8, borderRadius: 99 }}>
                              <div
                                className="progress-bar"
                                style={{
                                  width: `${Math.round((loc.count / maxCount) * 100)}%`,
                                  background: 'linear-gradient(90deg, #0d8a93, #22d3ee)',
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Recent Reports */}
          <div className="aqua-card-static mb-3">
            <div className="aqua-card-header">
              <h6 className="mb-0 fw-bold">Recent Reports</h6>
              <Link to="/coordinator/issues" className="small fw-semibold text-decoration-none" style={{ color: '#0d8a93' }}>
                View all issues &rarr;
              </Link>
            </div>
            <div className="table-responsive">
              <table className="aqua-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Category</th>
                    <th>Address</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Reported</th>
                    <th className="text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {(data.recentIssues || []).length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center text-muted py-4 small">
                        No water-loss reports have been submitted yet.
                      </td>
                    </tr>
                  ) : (
                    data.recentIssues.map((issue) => (
                      <tr key={issue.id}>
                        <td className="fw-bold">#{issue.id}</td>
                        <td>{formatEnumLabel(issue.category)}</td>
                        <td className="text-truncate" style={{ maxWidth: 260 }}>
                          {issue.address}
                        </td>
                        <td>
                          <PriorityBadge priority={issue.priority} score={issue.priorityScore} />
                        </td>
                        <td>
                          <StatusBadge status={issue.status} />
                        </td>
                        <td className="small text-muted text-nowrap">{formatDateTime(issue.createdAt)}</td>
                        <td className="text-end">
                          <Link to={`/issues/${issue.id}`} className="btn-aqua-outline btn-sm py-1 px-3">
                            Review
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2 text-muted small">
            <Info size={14} />
            <span>{data.disclaimer}</span>
          </div>
        </>
      ) : null}
    </AppLayout>
  );
}
