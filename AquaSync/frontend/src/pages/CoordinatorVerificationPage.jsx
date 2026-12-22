import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Info, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import { EmptyState, ErrorAlert, LoadingState } from '../components/CommonUI';
import { PriorityBadge, RiskBadge, StatusBadge } from '../components/Badges';
import { coordinatorApi, issuesApi } from '../api/services';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatDateTime, formatEnumLabel } from '../utils/format';

export default function CoordinatorVerificationPage() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const issues = await coordinatorApi.getIssues();
      const list = Array.isArray(issues) ? issues : [];
      const enriched = await Promise.all(
        list.map(async (issue) => {
          try {
            const auth = await issuesApi.getAuthenticity(issue.id);
            return { issue, auth };
          } catch {
            return { issue, auth: null };
          }
        })
      );
      enriched.sort((a, b) => (b.auth?.suspicionScore || 0) - (a.auth?.suspicionScore || 0));
      setRows(enriched);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load authenticity verification queue.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleToggleFlag = async (issueId, flagged) => {
    setBusyId(issueId);
    try {
      await issuesApi.flagFake(issueId, flagged);
      toast.success(flagged ? `Issue #${issueId} flagged for manual review.` : `Flag cleared for issue #${issueId}.`);
      await load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const reviewCount = rows.filter((r) => r.auth?.requiresManualReview || r.issue.markedFake).length;

  return (
    <AppLayout
      title="Report Verification & Screening"
      subtitle="Rule-based authenticity screening for human coordinator review"
      actions={
        <button type="button" onClick={load} className="btn-aqua-outline btn-sm">
          <RefreshCw size={15} /> Re-screen All
        </button>
      }
    >
      <div className="alert alert-info border-0 d-flex align-items-start gap-2 small mb-4">
        <Info size={17} className="flex-shrink-0 mt-1" />
        <span>
          <strong>Important:</strong> This screening uses transparent rule-based signals (declaration
          status, missing photo, rapid repeat submissions by the same user, manual coordinator flags)—it
          is <strong>not</strong> a trained machine learning model. Nearby reports are never treated as
          fake evidence, and final decisions always belong to human coordinators.
        </span>
      </div>

      <ErrorAlert message={error} onRetry={load} />

      <div className="aqua-card-static">
        <div className="aqua-card-header">
          <div className="d-flex align-items-center gap-2">
            {reviewCount > 0 ? <ShieldAlert size={18} color="#d97706" /> : <ShieldCheck size={18} color="#059669" />}
            <h6 className="mb-0 fw-bold">
              Screened Reports ({rows.length}) &middot; {reviewCount} requiring manual review
            </h6>
          </div>
        </div>

        {loading ? (
          <LoadingState message="Evaluating rule-based screening signals..." />
        ) : rows.length === 0 ? (
          <EmptyState title="No reports to verify" description="Submitted reports will appear here for screening." />
        ) : (
          <div className="table-responsive">
            <table className="aqua-table">
              <thead>
                <tr>
                  <th>Issue</th>
                  <th>Risk Level</th>
                  <th>Signals Detected</th>
                  <th>Status / Priority</th>
                  <th>Reported</th>
                  <th className="text-end">Manual Decision</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ issue, auth }) => (
                  <tr key={issue.id}>
                    <td>
                      <div className="fw-bold">#{issue.id} &middot; {formatEnumLabel(issue.category)}</div>
                      <div className="small text-muted text-truncate" style={{ maxWidth: 210 }}>
                        {issue.address}
                      </div>
                    </td>
                    <td>
                      {auth ? (
                        <RiskBadge riskLevel={auth.riskLevel} score={auth.suspicionScore} />
                      ) : (
                        <span className="small text-muted">N/A</span>
                      )}
                    </td>
                    <td style={{ maxWidth: 240 }}>
                      {auth?.reasons && auth.reasons.length > 0 ? (
                        <ul className="small text-secondary mb-0 ps-3">
                          {auth.reasons.map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                      ) : (
                        <span className="small text-success fw-medium">No risk signals triggered</span>
                      )}
                    </td>
                    <td>
                      <div className="d-flex flex-column gap-1 align-items-start">
                        <StatusBadge status={issue.status} />
                        <PriorityBadge priority={issue.priority} />
                      </div>
                    </td>
                    <td className="small text-muted text-nowrap">{formatDateTime(issue.createdAt)}</td>
                    <td className="text-end">
                      <div className="d-flex justify-content-end gap-2">
                        <button
                          type="button"
                          disabled={busyId === issue.id}
                          onClick={() => handleToggleFlag(issue.id, !issue.markedFake)}
                          className={`btn btn-sm ${
                            issue.markedFake ? 'btn-outline-success' : 'btn-outline-danger'
                          } rounded-3`}
                        >
                          {issue.markedFake ? 'Clear Flag' : 'Flag Review'}
                        </button>
                        <Link to={`/issues/${issue.id}`} className="btn-aqua-outline btn-sm py-1 px-2">
                          Inspect
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
