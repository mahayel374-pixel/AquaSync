import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Droplets,
  PlusCircle,
  SearchCheck,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from 'recharts';
import AppLayout from '../components/AppLayout';
import { StatCard, LoadingState, EmptyState, ErrorAlert } from '../components/CommonUI';
import { StatusBadge, PriorityBadge } from '../components/Badges';
import { reporterApi } from '../api/services';
import { extractErrorMessage } from '../api/client';
import { formatDateTime, formatEnumLabel, getStatusColor } from '../utils/format';

export default function ReporterDashboard() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await reporterApi.getMyIssues();
      setIssues(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load your submitted reports.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const stats = useMemo(() => {
    const total = issues.length;
    const pending = issues.filter((i) => i.status === 'OPEN' || i.status === 'REOPENED').length;
    const inspecting = issues.filter(
      (i) => i.status === 'ACCEPTED' || i.status === 'INSPECTING' || i.status === 'IN_PROGRESS'
    ).length;
    const resolved = issues.filter((i) => i.status === 'RESOLVED').length;

    const statusCounts = {};
    issues.forEach((i) => {
      statusCounts[i.status] = (statusCounts[i.status] || 0) + 1;
    });
    const chartData = Object.entries(statusCounts).map(([status, value]) => ({
      name: formatEnumLabel(status),
      value,
      color: getStatusColor(status),
    }));

    return { total, pending, inspecting, resolved, chartData };
  }, [issues]);

  return (
    <AppLayout
      title="Reporter Dashboard"
      subtitle="Track your submitted water-loss reports and repair progress"
      actions={
        <Link to="/report" className="btn-aqua btn-sm">
          <PlusCircle size={16} /> Report New Issue
        </Link>
      }
    >
      <ErrorAlert message={error} onRetry={load} />

      {loading ? (
        <LoadingState message="Loading your reports..." />
      ) : (
        <>
          <div className="row g-3 mb-4">
            <div className="col-sm-6 col-xl-3">
              <StatCard
                label="Total Submitted"
                value={stats.total}
                sub="All water-loss reports"
                icon={Droplets}
                iconBg="#e0f7fa"
                iconColor="#0b6e75"
              />
            </div>
            <div className="col-sm-6 col-xl-3">
              <StatCard
                label="Pending Review"
                value={stats.pending}
                sub="Open or reopened"
                icon={Clock}
                iconBg="#e0f2fe"
                iconColor="#0369a1"
              />
            </div>
            <div className="col-sm-6 col-xl-3">
              <StatCard
                label="Under Inspection / Repair"
                value={stats.inspecting}
                sub="Assigned to technician"
                icon={SearchCheck}
                iconBg="#fef3c7"
                iconColor="#92400e"
              />
            </div>
            <div className="col-sm-6 col-xl-3">
              <StatCard
                label="Resolved"
                value={stats.resolved}
                sub="Completed repairs"
                icon={CheckCircle2}
                iconBg="#d1fae5"
                iconColor="#065f46"
              />
            </div>
          </div>

          <div className="row g-4 mb-4">
            <div className="col-lg-5">
              <div className="aqua-card-static h-100">
                <div className="aqua-card-header">
                  <h6 className="mb-0 fw-bold">Status Distribution</h6>
                </div>
                <div className="aqua-card-body">
                  {stats.chartData.length === 0 ? (
                    <EmptyState
                      title="No reports yet"
                      description="Submit your first water-loss report to see your status breakdown."
                    />
                  ) : (
                    <div style={{ width: '100%', height: 260 }}>
                      <ResponsiveContainer>
                        <PieChart>
                          <Pie
                            data={stats.chartData}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={56}
                            outerRadius={88}
                            paddingAngle={3}
                          >
                            {stats.chartData.map((entry, idx) => (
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

            <div className="col-lg-7">
              <div className="aqua-card-static h-100">
                <div className="aqua-card-header">
                  <h6 className="mb-0 fw-bold">Recent Activity</h6>
                  <Link to="/report" className="small fw-semibold text-decoration-none" style={{ color: '#0d8a93' }}>
                    + New Report
                  </Link>
                </div>
                <div className="aqua-card-body">
                  {issues.length === 0 ? (
                    <EmptyState
                      title="No recent activity"
                      description="When you report a leak, updates from coordinators and technicians appear here."
                      action={
                        <Link to="/report" className="btn-aqua btn-sm">
                          <PlusCircle size={15} /> Submit First Report
                        </Link>
                      }
                    />
                  ) : (
                    <div className="d-flex flex-column gap-3">
                      {issues.slice(0, 5).map((issue) => (
                        <Link
                          key={issue.id}
                          to={`/issues/${issue.id}`}
                          className="text-decoration-none p-3 rounded-3 border d-flex flex-wrap align-items-center justify-content-between gap-2"
                          style={{ background: '#fbfdfe' }}
                        >
                          <div className="min-w-0">
                            <div className="d-flex align-items-center gap-2 mb-1">
                              <span className="fw-bold small text-dark">#{issue.id}</span>
                              <span className="fw-semibold small text-dark">
                                {formatEnumLabel(issue.category)}
                              </span>
                              <PriorityBadge priority={issue.priority} />
                            </div>
                            <div className="small text-muted text-truncate">{issue.address}</div>
                          </div>
                          <div className="d-flex align-items-center gap-2">
                            <StatusBadge status={issue.status} />
                            <ArrowRight size={15} color="#64748b" />
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="aqua-card-static">
            <div className="aqua-card-header">
              <h6 className="mb-0 fw-bold">Report History ({issues.length})</h6>
            </div>
            {issues.length === 0 ? (
              <EmptyState
                title="You haven't submitted any reports yet"
                description="Spot a leaking tap, damaged pipeline, or overflowing tank? Report it with location pin and photo."
                action={
                  <Link to="/report" className="btn-aqua btn-sm">
                    <PlusCircle size={15} /> Report Water Loss
                  </Link>
                }
              />
            ) : (
              <div className="table-responsive">
                <table className="aqua-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Category</th>
                      <th>Location</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th>Submitted</th>
                      <th>Technician</th>
                      <th className="text-end">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {issues.map((issue) => (
                      <tr key={issue.id}>
                        <td className="fw-bold">#{issue.id}</td>
                        <td>{formatEnumLabel(issue.category)}</td>
                        <td style={{ maxWidth: 260 }} className="text-truncate">
                          {issue.address}
                        </td>
                        <td>
                          <PriorityBadge priority={issue.priority} score={issue.priorityScore} />
                        </td>
                        <td>
                          <StatusBadge status={issue.status} />
                        </td>
                        <td className="small text-muted text-nowrap">
                          {formatDateTime(issue.createdAt)}
                        </td>
                        <td className="small text-secondary">
                          {issue.assignedTechnicianName || 'Pending assignment'}
                        </td>
                        <td className="text-end">
                          <Link
                            to={`/issues/${issue.id}`}
                            className="btn-aqua-outline btn-sm py-1 px-3"
                          >
                            {issue.status === 'RESOLVED' && !issue.hasFeedback ? 'Review & Rate' : 'Track'}
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </AppLayout>
  );
}
