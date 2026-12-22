import React, { useEffect, useState } from 'react';
import { ShieldAlert, ShieldCheck, Info, AlertTriangle } from 'lucide-react';
import { issuesApi } from '../api/services';
import { RiskBadge } from './Badges';

export default function AuthenticityPanel({ issueId, markedFake, onToggleFlag, toggling = false }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await issuesApi.getAuthenticity(issueId);
      setData(res);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load authenticity check.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (issueId) load();
  }, [issueId, markedFake]);

  return (
    <div className="aqua-card-static">
      <div className="aqua-card-header">
        <div className="d-flex align-items-center gap-2">
          {data?.riskLevel === 'HIGH' ? (
            <ShieldAlert size={18} color="#dc2626" />
          ) : (
            <ShieldCheck size={18} color="#059669" />
          )}
          <h6 className="mb-0 fw-bold">Authenticity Screening</h6>
        </div>
        {data && <RiskBadge riskLevel={data.riskLevel} score={data.suspicionScore} />}
      </div>
      <div className="aqua-card-body">
        {loading ? (
          <div className="small text-muted">Running rule-based checks...</div>
        ) : error ? (
          <div className="small text-danger">{error}</div>
        ) : data ? (
          <>
            <div className="mb-3">
              <div className="d-flex justify-content-between small mb-1">
                <span className="text-muted fw-medium">Suspicion Score (Rule-Based)</span>
                <span className="fw-bold">{data.suspicionScore} / 100</span>
              </div>
              <div className="progress" style={{ height: 8, borderRadius: 99 }}>
                <div
                  className="progress-bar"
                  style={{
                    width: `${data.suspicionScore}%`,
                    background:
                      data.riskLevel === 'HIGH'
                        ? '#dc2626'
                        : data.riskLevel === 'MEDIUM'
                        ? '#d97706'
                        : '#059669',
                  }}
                />
              </div>
            </div>

            {data.requiresManualReview && (
              <div className="alert alert-warning d-flex align-items-center gap-2 py-2 px-3 small mb-3 border-0">
                <AlertTriangle size={16} className="flex-shrink-0" />
                <span>Manual coordinator review is recommended before dispatch.</span>
              </div>
            )}

            <div className="mb-3">
              <div className="small fw-semibold text-dark mb-2">Detection Signals</div>
              {data.reasons && data.reasons.length > 0 ? (
                <ul className="small text-secondary ps-3 mb-0">
                  {data.reasons.map((r, i) => (
                    <li key={i} className="mb-1">{r}</li>
                  ))}
                </ul>
              ) : (
                <div className="small text-success fw-medium">
                  No suspicious rule-based signals triggered.
                </div>
              )}
            </div>

            {onToggleFlag && (
              <div className="d-flex gap-2 mb-3">
                <button
                  type="button"
                  disabled={toggling}
                  onClick={() => onToggleFlag(!markedFake)}
                  className={`btn btn-sm ${markedFake ? 'btn-outline-success' : 'btn-outline-danger'} rounded-3`}
                >
                  {toggling
                    ? 'Updating...'
                    : markedFake
                    ? 'Clear Review Flag'
                    : 'Flag for Manual Review'}
                </button>
              </div>
            )}

            <div className="d-flex align-items-start gap-2 text-muted" style={{ fontSize: 11.5 }}>
              <Info size={14} className="flex-shrink-0 mt-1" />
              <span>
                Rule-based screening only (not ML). Nearby reports are never treated as fake evidence,
                and flagged reports require human coordinator review.
              </span>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
