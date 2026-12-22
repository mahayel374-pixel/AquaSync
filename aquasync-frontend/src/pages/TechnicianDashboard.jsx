import { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';
import ProfileMenu from '../components/ProfileMenu';
import {
  Droplets,
  CheckCircle2,
  Clock,
  ClipboardList,
  MapPin,
  Sparkles,
  RefreshCw,
  X,
  Gauge,
  CalendarClock,
  Waves,
  LogOut,
  Search,
  MessageSquarePlus,
  Send,
} from 'lucide-react';

export default function TechnicianDashboard({ user, onLogout }) {
  const technicianId = user?.userId || user?.id || 1;
  const technicianName = user?.name || `Technician #${technicianId}`;

  const [stats, setStats] = useState(null);
  const [issues, setIssues] = useState([]);
  const [search, setSearch] = useState('');
  const [hoveredRow, setHoveredRow] = useState(null);
  const [selectedIntel, setSelectedIntel] = useState(null);
  const [intelLoadingId, setIntelLoadingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Comment / work completion modal state
  const [selectedIssueForUpdate, setSelectedIssueForUpdate] = useState(null);
  const [repairNotes, setRepairNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState('');
  const [submitError, setSubmitError] = useState('');

  const handleLogout = () => {
    if (onLogout) {
      onLogout();
    } else {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
  };

  const fetchDashboard = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    try {
      const [statsRes, issuesRes] = await Promise.all([
        axiosClient.get(`/api/issues/technicians/${technicianId}/stats`).catch(() => ({ data: null })),
        axiosClient.get('/api/coordinator/issues'),
      ]);
      const allIssues = Array.isArray(issuesRes.data) ? issuesRes.data : [];
      const myIssues = allIssues.filter(
        (issue) =>
          issue.assignedTechnicianId === technicianId ||
          issue.technician?.id === technicianId
      );
      setIssues(myIssues);
      setStats(
        statsRes.data || {
          totalAssigned: myIssues.length,
          pending: myIssues.filter((i) => i.status !== 'RESOLVED').length,
          totalResolved: myIssues.filter((i) => i.status === 'RESOLVED').length,
        }
      );
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [technicianId]);

  const handleViewIntelligence = async (issueId) => {
    setIntelLoadingId(issueId);
    try {
      const res = await axiosClient.get(`/api/issues/${issueId}/intelligence`);
      setSelectedIntel(res.data);
    } catch {
      setSelectedIntel({ error: 'Unable to fetch water intelligence for this issue.' });
    } finally {
      setIntelLoadingId(null);
    }
  };

  const openUpdateModal = (issue) => {
    setSelectedIssueForUpdate(issue);
    setRepairNotes('');
    setSubmitError('');
  };

  const closeUpdateModal = () => {
    setSelectedIssueForUpdate(null);
    setRepairNotes('');
    setSubmitError('');
  };

  const handleSubmitUpdate = async (e) => {
    e.preventDefault();
    if (!repairNotes.trim()) {
      setSubmitError('Please write a comment about whether the work is done or not.');
      return;
    }

    const workOrderId = selectedIssueForUpdate.workOrderId || selectedIssueForUpdate.id;
    setSubmitting(true);
    setSubmitError('');
    try {
      await axiosClient.post(`/technician/work-orders/${workOrderId}/resolve`, {
        repairNotes: repairNotes.trim(),
        evidenceUrl: '',
      });
      setSubmitSuccess(`Work update for Issue #${selectedIssueForUpdate.id} sent to the Coordinator!`);
      closeUpdateModal();
      fetchDashboard(true);
      setTimeout(() => setSubmitSuccess(''), 5000);
    } catch (err) {
      setSubmitError('Failed to send update to coordinator. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredIssues = issues.filter((issue) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      String(issue.id).includes(q) ||
      issue.category?.toLowerCase().includes(q) ||
      issue.address?.toLowerCase().includes(q) ||
      issue.priority?.toLowerCase().includes(q) ||
      issue.status?.toLowerCase().includes(q)
    );
  });

  const getPriorityStyle = (priority) => {
    switch (priority) {
      case 'CRITICAL':
        return { bg: '#fef2f2', color: '#dc2626', border: '#fecaca', dot: '#dc2626' };
      case 'HIGH':
        return { bg: '#fff7ed', color: '#ea580c', border: '#fed7aa', dot: '#ea580c' };
      case 'MEDIUM':
        return { bg: '#fefce8', color: '#ca8a04', border: '#fef08a', dot: '#ca8a04' };
      default:
        return { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0', dot: '#16a34a' };
    }
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case 'RESOLVED':
        return { bg: '#ecfdf5', color: '#059669' };
      case 'COMPLETED':
        return { bg: '#e0f2fe', color: '#0369a1' };
      case 'IN_PROGRESS':
        return { bg: '#eff6ff', color: '#2563eb' };
      default:
        return { bg: '#f1f5f9', color: '#475569' };
    }
  };

  if (loading) {
    return (
      <div style={styles.loadingScreen}>
        <div style={styles.loadingCard}>
          <Droplets size={40} color="#0284c7" />
          <p style={styles.loadingText}>Loading AquaSync Command Center...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      {/* Top Ocean Header */}
      <header style={styles.navbar}>
        <div style={styles.navInner}>
          <div style={styles.brand}>
            <div style={styles.logoBox}>
              <Droplets size={24} color="#38bdf8" />
            </div>
            <div>
              <span style={styles.brandText}>AquaSync</span>
              <span style={styles.brandSub}>Technician Portal</span>
            </div>
          </div>

          <div style={styles.navRight}>
            <ProfileMenu user={user} />
            <button
              onClick={() => fetchDashboard(true)}
              disabled={refreshing}
              style={styles.refreshBtn}
            >
              <RefreshCw
                size={15}
                style={{
                  transform: refreshing ? 'rotate(360deg)' : 'none',
                  transition: 'transform 0.5s ease',
                }}
              />
              {refreshing ? 'Syncing...' : 'Refresh'}
            </button>
            <button onClick={handleLogout} style={styles.logoutBtn}>
              <LogOut size={15} />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main style={styles.main}>
        {/* Welcome Banner */}
        <section style={styles.heroBanner}>
          <div>
            <h1 style={styles.heroTitle}>Field Operations Dashboard</h1>
            <p style={styles.heroSubtitle}>
              Real-time overview of water issues assigned to you, sorted by priority score.
            </p>
          </div>
        </section>

        {submitSuccess && (
          <div style={styles.successBox}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <CheckCircle2 size={18} />
              <span>{submitSuccess}</span>
            </div>
            <button onClick={() => setSubmitSuccess('')} style={styles.alertClose}>
              <X size={16} />
            </button>
          </div>
        )}

        {/* KPI Stats Grid */}
        <section style={styles.statsGrid}>
          <div style={{ ...styles.statCard, borderTop: '4px solid #0284c7' }}>
            <div style={{ ...styles.iconWrap, backgroundColor: '#e0f2fe' }}>
              <ClipboardList size={24} color="#0284c7" />
            </div>
            <div>
              <p style={styles.statLabel}>Total Assigned</p>
              <h2 style={styles.statValue}>{stats?.totalAssigned ?? 0}</h2>
            </div>
          </div>

          <div style={{ ...styles.statCard, borderTop: '4px solid #f59e0b' }}>
            <div style={{ ...styles.iconWrap, backgroundColor: '#fef3c7' }}>
              <Clock size={24} color="#d97706" />
            </div>
            <div>
              <p style={styles.statLabel}>Pending Work</p>
              <h2 style={styles.statValue}>{stats?.pending ?? 0}</h2>
            </div>
          </div>

          <div style={{ ...styles.statCard, borderTop: '4px solid #10b981' }}>
            <div style={{ ...styles.iconWrap, backgroundColor: '#d1fae5' }}>
              <CheckCircle2 size={24} color="#059669" />
            </div>
            <div>
              <p style={styles.statLabel}>Resolved</p>
              <h2 style={styles.statValue}>{stats?.totalResolved ?? 0}</h2>
            </div>
          </div>
        </section>

        {/* Water Intelligence Spotlight Card */}
        {selectedIntel && (
          <section style={styles.intelBox}>
            <div style={styles.intelHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <div style={styles.intelIconBadge}>
                  <Sparkles size={18} color="#0284c7" />
                </div>
                <div>
                  <h3 style={styles.intelTitle}>
                    Water Intelligence {selectedIntel.issueId ? `— Issue #${selectedIntel.issueId}` : ''}
                  </h3>
                  <p style={styles.intelSub}>Automated impact & SLA analysis</p>
                </div>
              </div>
              <button onClick={() => setSelectedIntel(null)} style={styles.closeBtn}>
                <X size={16} /> Close
              </button>
            </div>

            {selectedIntel.error ? (
              <p style={{ margin: '0.75rem 0 0', color: '#dc2626', fontSize: '0.92rem' }}>
                {selectedIntel.error}
              </p>
            ) : (
              <>
                <div style={styles.intelGrid}>
                  <div style={styles.intelMetric}>
                    <Gauge size={16} color="#0284c7" />
                    <span style={styles.intelMetricLabel}>Priority</span>
                    <strong style={styles.intelMetricValue}>{selectedIntel.priority}</strong>
                  </div>
                  <div style={styles.intelMetric}>
                    <Waves size={16} color="#0284c7" />
                    <span style={styles.intelMetricLabel}>Est. Loss / Hr</span>
                    <strong style={styles.intelMetricValue}>
                      {selectedIntel.estimatedLitersPerHour} L
                    </strong>
                  </div>
                  <div style={styles.intelMetric}>
                    <Droplets size={16} color="#0284c7" />
                    <span style={styles.intelMetricLabel}>Est. Daily Loss</span>
                    <strong style={styles.intelMetricValue}>
                      {selectedIntel.estimatedDailyLossLiters} L
                    </strong>
                  </div>
                  <div style={styles.intelMetric}>
                    <CalendarClock size={16} color="#0284c7" />
                    <span style={styles.intelMetricLabel}>Recommended SLA</span>
                    <strong style={styles.intelMetricValue}>{selectedIntel.recommendedSla}</strong>
                  </div>
                </div>
                <div style={styles.adviceBox}>
                  <strong>Recommended Action:</strong> {selectedIntel.actionAdvice}
                </div>
              </>
            )}
          </section>
        )}

        {/* Assigned Issues Table */}
        <section style={styles.tableCard}>
          <div style={styles.tableHeaderRow}>
            <div>
              <h3 style={styles.sectionTitle}>Assigned Water Issues</h3>
              <p style={styles.sectionSub}>Prioritized queue based on severity and impact</p>
            </div>

            <div style={styles.tableControls}>
              <div style={styles.searchWrap}>
                <Search size={15} color="#64748b" />
                <input
                  type="text"
                  placeholder="Search ID, category, location..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={styles.searchInput}
                />
              </div>
              <span style={styles.countBadge}>
                {filteredIssues.length} {filteredIssues.length === 1 ? 'Issue' : 'Issues'}
              </span>
            </div>
          </div>

          {filteredIssues.length === 0 ? (
            <div style={styles.emptyState}>
              <div style={styles.emptyIconWrap}>
                <Droplets size={32} color="#94a3b8" />
              </div>
              <h4 style={styles.emptyTitle}>
                {search ? 'No matching issues' : 'All caught up!'}
              </h4>
              <p style={styles.emptyText}>
                {search
                  ? 'No assigned water issues match your search.'
                  : `No water issues are currently assigned to ${technicianName}. New assignments from the coordinator will appear here automatically.`}
              </p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>ID</th>
                    <th style={styles.th}>Category</th>
                    <th style={styles.th}>Location</th>
                    <th style={styles.th}>Priority</th>
                    <th style={styles.th}>Score</th>
                    <th style={styles.th}>Status</th>
                    <th style={{ ...styles.th, textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredIssues.map((issue) => {
                    const pStyle = getPriorityStyle(issue.priority);
                    const sStyle = getStatusStyle(issue.status);
                    const isFinished =
                      issue.status === 'COMPLETED' || issue.status === 'RESOLVED';

                    return (
                      <tr
                        key={issue.id}
                        onMouseEnter={() => setHoveredRow(issue.id)}
                        onMouseLeave={() => setHoveredRow(null)}
                        style={{
                          ...styles.tr,
                          backgroundColor: hoveredRow === issue.id ? '#f8fafc' : '#ffffff',
                          transition: 'background-color 0.15s ease',
                        }}
                      >
                        <td style={{ ...styles.td, fontWeight: 700, color: '#0f172a' }}>
                          #{issue.id}
                        </td>
                        <td style={{ ...styles.td, fontWeight: 600 }}>
                          {issue.category ? issue.category.replace('_', ' ') : 'N/A'}
                        </td>
                        <td style={styles.td}>
                          <span style={styles.locationCell}>
                            <MapPin size={15} color="#0284c7" />
                            {issue.address || 'No address provided'}
                          </span>
                        </td>
                        <td style={styles.td}>
                          <span
                            style={{
                              ...styles.pill,
                              backgroundColor: pStyle.bg,
                              color: pStyle.color,
                              border: `1px solid ${pStyle.border}`,
                            }}
                          >
                            <span
                              style={{
                                width: '6px',
                                height: '6px',
                                borderRadius: '50%',
                                backgroundColor: pStyle.dot,
                              }}
                            />
                            {issue.priority || 'MEDIUM'}
                          </span>
                        </td>
                        <td style={{ ...styles.td, fontWeight: 700, color: '#334155' }}>
                          {issue.priorityScore ?? 0}
                        </td>
                        <td style={styles.td}>
                          <span
                            style={{
                              ...styles.statusPill,
                              backgroundColor: sStyle.bg,
                              color: sStyle.color,
                            }}
                          >
                            {issue.status || 'OPEN'}
                          </span>
                        </td>
                        <td style={{ ...styles.td, textAlign: 'right' }}>
                          <div style={styles.actionGroup}>
                            <button
                              onClick={() => handleViewIntelligence(issue.id)}
                              disabled={intelLoadingId === issue.id}
                              style={styles.actionBtn}
                            >
                              <Sparkles size={14} />
                              {intelLoadingId === issue.id ? 'Loading...' : 'Intelligence'}
                            </button>
                            {!isFinished && (
                              <button
                                onClick={() => openUpdateModal(issue)}
                                style={styles.updateBtn}
                              >
                                <MessageSquarePlus size={14} />
                                Submit Update
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {/* Work Status Comment Modal */}
      {selectedIssueForUpdate && (
        <div style={styles.modalOverlay} onClick={closeUpdateModal}>
          <div style={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <div>
                <h3 style={styles.modalTitle}>
                  Work Update — Issue #{selectedIssueForUpdate.id}
                </h3>
                <p style={styles.modalSub}>
                  Send your status comment directly to the Coordinator for review.
                </p>
              </div>
              <button onClick={closeUpdateModal} style={styles.modalCloseIcon}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitUpdate}>
              <label style={styles.textareaLabel}>
                Is the work completed or not? Add details:
              </label>
              <textarea
                rows={4}
                placeholder="e.g., Work is done — replaced the leaking valve and tested pressure. / Work not done — waiting for replacement pipe."
                value={repairNotes}
                onChange={(e) => setRepairNotes(e.target.value)}
                style={styles.textarea}
                autoFocus
              />

              {submitError && (
                <p style={styles.modalError}>{submitError}</p>
              )}

              <div style={styles.modalActions}>
                <button
                  type="button"
                  onClick={closeUpdateModal}
                  style={styles.cancelBtn}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={styles.submitBtn}
                  disabled={submitting}
                >
                  <Send size={14} />
                  {submitting ? 'Sending...' : 'Send to Coordinator'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  loadingScreen: {
    minHeight: '100vh',
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8fafc',
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
  },
  loadingCard: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.75rem',
  },
  loadingText: {
    color: '#475569',
    fontSize: '0.95rem',
    fontWeight: 500,
    margin: 0,
  },
  page: {
    width: '100%',
    minHeight: '100vh',
    backgroundColor: '#f1f5f9',
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    color: '#0f172a',
    paddingBottom: '3rem',
  },
  navbar: {
    width: '100%',
    background: 'linear-gradient(135deg, #0f172a 0%, #0c4a6e 100%)',
    padding: '1rem 0',
    boxShadow: '0 4px 20px rgba(15, 23, 42, 0.15)',
    position: 'sticky',
    top: 0,
    zIndex: 10,
  },
  navInner: {
    width: '100%',
    padding: '0 2rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '0.75rem',
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  logoBox: {
    width: '40px',
    height: '40px',
    borderRadius: '10px',
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    border: '1px solid rgba(56, 189, 248, 0.3)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    display: 'block',
    fontSize: '1.2rem',
    fontWeight: 800,
    color: '#ffffff',
    letterSpacing: '-0.02em',
  },
  brandSub: {
    display: 'block',
    fontSize: '0.72rem',
    color: '#bae6fd',
    fontWeight: 500,
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
  },
  navRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    flexWrap: 'wrap',
  },
  refreshBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.45rem 0.9rem',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#0284c7',
    color: '#ffffff',
    fontSize: '0.82rem',
    fontWeight: 600,
    cursor: 'pointer',
    boxShadow: '0 2px 6px rgba(2, 132, 199, 0.35)',
  },
  logoutBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.45rem 0.9rem',
    borderRadius: '8px',
    border: '1px solid rgba(248, 113, 113, 0.45)',
    backgroundColor: 'rgba(220, 38, 38, 0.85)',
    color: '#ffffff',
    fontSize: '0.82rem',
    fontWeight: 600,
    cursor: 'pointer',
    boxShadow: '0 2px 6px rgba(220, 38, 38, 0.3)',
  },
  main: {
    width: '100%',
    padding: '1.75rem 2rem 0',
  },
  heroBanner: {
    marginBottom: '1.5rem',
  },
  heroTitle: {
    margin: 0,
    fontSize: '1.65rem',
    fontWeight: 800,
    color: '#0f172a',
    letterSpacing: '-0.02em',
  },
  heroSubtitle: {
    margin: '0.3rem 0 0',
    fontSize: '0.95rem',
    color: '#64748b',
  },
  successBox: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.6rem',
    backgroundColor: '#ecfdf5',
    border: '1px solid #a7f3d0',
    color: '#047857',
    padding: '0.85rem 1rem',
    borderRadius: '10px',
    marginBottom: '1.5rem',
    fontSize: '0.9rem',
    fontWeight: 600,
  },
  alertClose: {
    background: 'transparent',
    border: 'none',
    color: 'inherit',
    cursor: 'pointer',
    display: 'flex',
    padding: '2px',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '1.25rem',
    marginBottom: '1.75rem',
  },
  statCard: {
    backgroundColor: '#ffffff',
    padding: '1.4rem 1.5rem',
    borderRadius: '14px',
    display: 'flex',
    alignItems: 'center',
    gap: '1.1rem',
    boxShadow: '0 4px 14px rgba(15, 23, 42, 0.05)',
  },
  iconWrap: {
    width: '50px',
    height: '50px',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  statLabel: {
    margin: 0,
    fontSize: '0.82rem',
    fontWeight: 600,
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  statValue: {
    margin: '0.2rem 0 0',
    fontSize: '2rem',
    fontWeight: 800,
    color: '#0f172a',
    lineHeight: 1.1,
  },
  intelBox: {
    background: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
    border: '1px solid #7dd3fc',
    borderRadius: '14px',
    padding: '1.4rem 1.5rem',
    marginBottom: '1.75rem',
    boxShadow: '0 6px 18px rgba(2, 132, 199, 0.08)',
  },
  intelHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1.1rem',
  },
  intelIconBadge: {
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    backgroundColor: '#ffffff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 2px 6px rgba(2, 132, 199, 0.12)',
  },
  intelTitle: {
    margin: 0,
    fontSize: '1.05rem',
    fontWeight: 700,
    color: '#0c4a6e',
  },
  intelSub: {
    margin: '0.1rem 0 0',
    fontSize: '0.8rem',
    color: '#0369a1',
  },
  closeBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    border: 'none',
    backgroundColor: '#0284c7',
    color: '#ffffff',
    padding: '0.4rem 0.8rem',
    borderRadius: '8px',
    fontSize: '0.8rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  intelGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
    gap: '0.85rem',
    marginBottom: '1rem',
  },
  intelMetric: {
    backgroundColor: '#ffffff',
    padding: '0.9rem 1rem',
    borderRadius: '10px',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
    boxShadow: '0 1px 4px rgba(12, 74, 110, 0.06)',
  },
  intelMetricLabel: {
    fontSize: '0.75rem',
    color: '#64748b',
    fontWeight: 600,
    textTransform: 'uppercase',
  },
  intelMetricValue: {
    fontSize: '1.05rem',
    color: '#0f172a',
    fontWeight: 700,
  },
  adviceBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    borderLeft: '4px solid #0284c7',
    padding: '0.75rem 1rem',
    borderRadius: '6px',
    fontSize: '0.9rem',
    color: '#0c4a6e',
  },
  tableCard: {
    backgroundColor: '#ffffff',
    borderRadius: '14px',
    padding: '1.5rem',
    boxShadow: '0 4px 14px rgba(15, 23, 42, 0.05)',
  },
  tableHeaderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '0.75rem',
    marginBottom: '1.25rem',
  },
  tableControls: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    flexWrap: 'wrap',
  },
  searchWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#f8fafc',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    padding: '6px 10px',
    minWidth: '220px',
  },
  searchInput: {
    border: 'none',
    outline: 'none',
    background: 'transparent',
    fontSize: '0.85rem',
    color: '#0f172a',
    width: '100%',
  },
  sectionTitle: {
    margin: 0,
    fontSize: '1.15rem',
    fontWeight: 700,
    color: '#0f172a',
  },
  sectionSub: {
    margin: '0.2rem 0 0',
    fontSize: '0.83rem',
    color: '#64748b',
  },
  countBadge: {
    backgroundColor: '#f1f5f9',
    color: '#334155',
    padding: '0.35rem 0.75rem',
    borderRadius: '999px',
    fontSize: '0.78rem',
    fontWeight: 700,
  },
  emptyState: {
    textAlign: 'center',
    padding: '3rem 1.5rem',
    backgroundColor: '#f8fafc',
    borderRadius: '12px',
    border: '1px dashed #cbd5e1',
  },
  emptyIconWrap: {
    width: '60px',
    height: '60px',
    margin: '0 auto 1rem',
    borderRadius: '50%',
    backgroundColor: '#e2e8f0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    margin: '0 0 0.35rem',
    fontSize: '1.05rem',
    fontWeight: 700,
    color: '#334155',
  },
  emptyText: {
    margin: '0 auto',
    maxWidth: '420px',
    fontSize: '0.88rem',
    color: '#64748b',
    lineHeight: 1.5,
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    textAlign: 'left',
  },
  th: {
    padding: '0.85rem 1rem',
    borderBottom: '2px solid #e2e8f0',
    fontSize: '0.75rem',
    fontWeight: 700,
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  tr: {
    borderBottom: '1px solid #f1f5f9',
  },
  td: {
    padding: '1rem',
    fontSize: '0.9rem',
    color: '#334155',
  },
  locationCell: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
  },
  pill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.28rem 0.65rem',
    borderRadius: '999px',
    fontSize: '0.74rem',
    fontWeight: 700,
  },
  statusPill: {
    padding: '0.28rem 0.65rem',
    borderRadius: '6px',
    fontSize: '0.75rem',
    fontWeight: 700,
  },
  actionGroup: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    justifyContent: 'flex-end',
  },
  actionBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.45rem 0.85rem',
    background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '0.8rem',
    fontWeight: 600,
    boxShadow: '0 2px 6px rgba(2, 132, 199, 0.25)',
  },
  updateBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.45rem 0.85rem',
    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '0.8rem',
    fontWeight: 600,
    boxShadow: '0 2px 6px rgba(16, 185, 129, 0.25)',
  },
  modalOverlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 50,
    padding: '1rem',
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderRadius: '14px',
    width: '100%',
    maxWidth: '480px',
    padding: '1.5rem',
    boxShadow: '0 20px 45px rgba(15, 23, 42, 0.25)',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '1rem',
  },
  modalTitle: {
    margin: 0,
    fontSize: '1.15rem',
    fontWeight: 800,
    color: '#0f172a',
  },
  modalSub: {
    margin: '0.25rem 0 0',
    fontSize: '0.85rem',
    color: '#64748b',
  },
  modalCloseIcon: {
    border: 'none',
    background: 'transparent',
    color: '#64748b',
    cursor: 'pointer',
    padding: '0.25rem',
  },
  textareaLabel: {
    display: 'block',
    fontSize: '0.85rem',
    fontWeight: 600,
    color: '#334155',
    marginBottom: '0.5rem',
  },
  textarea: {
    width: '100%',
    boxSizing: 'border-box',
    borderRadius: '10px',
    border: '1px solid #cbd5e1',
    padding: '0.75rem 0.9rem',
    fontSize: '0.9rem',
    fontFamily: 'inherit',
    color: '#0f172a',
    outline: 'none',
    resize: 'vertical',
  },
  modalError: {
    margin: '0.5rem 0 0',
    fontSize: '0.83rem',
    color: '#dc2626',
    fontWeight: 500,
  },
  modalActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '0.6rem',
    marginTop: '1.25rem',
  },
  cancelBtn: {
    padding: '0.5rem 1rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#475569',
    fontSize: '0.85rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  submitBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.5rem 1.1rem',
    borderRadius: '8px',
    border: 'none',
    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
    color: '#ffffff',
    fontSize: '0.85rem',
    fontWeight: 600,
    cursor: 'pointer',
    boxShadow: '0 2px 6px rgba(16, 185, 129, 0.3)',
  },
};