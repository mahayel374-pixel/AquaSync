import React from 'react';
import { formatEnumLabel } from '../utils/format';

export function StatusBadge({ status }) {
  if (!status) return <span className="status-badge status-OPEN">Unknown</span>;
  return <span className={`status-badge status-${status}`}>{formatEnumLabel(status)}</span>;
}

export function PriorityBadge({ priority, score }) {
  const p = priority || 'MEDIUM';
  return (
    <span className={`priority-badge priority-${p}`}>
      {formatEnumLabel(p)}
      {score !== null && score !== undefined && (
        <span style={{ opacity: 0.78 }}>({score})</span>
      )}
    </span>
  );
}

export function RiskBadge({ riskLevel, score }) {
  const r = riskLevel || 'LOW';
  return (
    <span className={`risk-badge risk-${r}`}>
      {r} RISK
      {score !== null && score !== undefined && (
        <span style={{ opacity: 0.8 }}>({score}/100)</span>
      )}
    </span>
  );
}
