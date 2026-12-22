import React, { useEffect, useState } from 'react';
import { Clock, Droplets, Gauge, Info, Sparkles } from 'lucide-react';
import { issuesApi } from '../api/services';
import { PriorityBadge } from './Badges';
import { formatLiters } from '../utils/format';

export default function IssueIntelligencePanel({ issueId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await issuesApi.getIntelligence(issueId);
        if (active) setData(res);
      } catch (err) {
        if (active) setError(err.response?.data?.error || 'Could not load intelligence estimate.');
      } finally {
        if (active) setLoading(false);
      }
    };
    if (issueId) load();
    return () => {
      active = false;
    };
  }, [issueId]);

  return (
    <div className="aqua-card-static">
      <div className="aqua-card-header">
        <div className="d-flex align-items-center gap-2">
          <Sparkles size={18} color="#0d8a93" />
          <h6 className="mb-0 fw-bold">Smart Water Intelligence</h6>
        </div>
        <span className="badge bg-info-subtle text-info-emphasis rounded-pill" style={{ fontSize: 11 }}>
          Estimated Values
        </span>
      </div>
      <div className="aqua-card-body">
        {loading ? (
          <div className="small text-muted">Calculating water-loss estimates...</div>
        ) : error ? (
          <div className="small text-danger">{error}</div>
        ) : data ? (
          <>
            <div className="row g-3 mb-3">
              <div className="col-6">
                <div className="p-3 rounded-3" style={{ background: '#f0fbfc' }}>
                  <div className="d-flex align-items-center gap-1 text-muted small mb-1">
                    <Droplets size={14} color="#0d8a93" /> Est. Loss / Hour
                  </div>
                  <div className="fw-bold fs-5 text-dark">
                    ~{formatLiters(data.estimatedLitersPerHour)}
                  </div>
                </div>
              </div>
              <div className="col-6">
                <div className="p-3 rounded-3" style={{ background: '#fff7ed' }}>
                  <div className="d-flex align-items-center gap-1 text-muted small mb-1">
                    <Gauge size={14} color="#ea580c" /> Est. Daily Loss
                  </div>
                  <div className="fw-bold fs-5 text-dark">
                    ~{formatLiters(data.estimatedDailyLossLiters)}
                  </div>
                </div>
              </div>
              <div className="col-6">
                <div className="p-3 rounded-3 bg-light">
                  <div className="d-flex align-items-center gap-1 text-muted small mb-1">
                    <Clock size={14} /> Recommended SLA
                  </div>
                  <div className="fw-bold text-dark">{data.recommendedSla}</div>
                </div>
              </div>
              <div className="col-6">
                <div className="p-3 rounded-3 bg-light">
                  <div className="text-muted small mb-1">Priority Level</div>
                  <PriorityBadge priority={data.priority} score={data.priorityScore} />
                </div>
              </div>
            </div>

            <div className="p-3 rounded-3 border bg-white mb-2">
              <div className="small fw-semibold text-dark mb-1">Recommended Action</div>
              <div className="small text-secondary">{data.actionAdvice}</div>
            </div>

            <div className="d-flex align-items-start gap-2 text-muted" style={{ fontSize: 11.5 }}>
              <Info size={14} className="flex-shrink-0 mt-1" />
              <span>
                Rule-based estimate only — not measured water flow or actual water saved.
              </span>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
