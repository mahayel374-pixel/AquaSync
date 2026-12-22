import React from 'react';
import { StatusBadge } from './Badges';
import { formatDateTime, formatEnumLabel } from '../utils/format';
import { Clock } from 'lucide-react';

export default function IssueTimeline({ events = [] }) {
  if (!events || events.length === 0) {
    return (
      <div className="text-muted small py-3 d-flex align-items-center gap-2">
        <Clock size={15} /> No activity events recorded yet.
      </div>
    );
  }

  return (
    <div className="timeline">
      {events.map((ev, idx) => (
        <div key={ev.id || idx} className="timeline-item">
          <div className="timeline-dot" />
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
            <div className="d-flex flex-wrap align-items-center gap-2">
              <span className="fw-semibold small text-dark">{ev.actorName || 'System'}</span>
              {ev.actorRole && (
                <span className="badge bg-light text-secondary border" style={{ fontSize: 10 }}>
                  {formatEnumLabel(ev.actorRole)}
                </span>
              )}
              {ev.newStatus && <StatusBadge status={ev.newStatus} />}
            </div>
            <span className="text-muted" style={{ fontSize: 12 }}>
              {formatDateTime(ev.createdAt)}
            </span>
          </div>
          {ev.note && (
            <p className="mb-0 small text-secondary" style={{ lineHeight: 1.5 }}>
              {ev.note}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
