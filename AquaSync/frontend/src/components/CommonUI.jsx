import React from 'react';
import { AlertCircle, Droplets } from 'lucide-react';

export function StatCard({ label, value, sub, icon: Icon, iconBg = '#e0f7fa', iconColor = '#0b6e75' }) {
  return (
    <div className="stat-card">
      <div className="min-w-0">
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {sub && <div className="stat-sub">{sub}</div>}
      </div>
      {Icon && (
        <div className="stat-icon" style={{ background: iconBg, color: iconColor }}>
          <Icon size={21} />
        </div>
      )}
    </div>
  );
}

export function LoadingState({ message = 'Loading data...' }) {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center py-5 text-muted">
      <div className="spinner-border text-info mb-3" role="status" style={{ width: 32, height: 32 }}>
        <span className="visually-hidden">Loading...</span>
      </div>
      <div className="small fw-medium">{message}</div>
    </div>
  );
}

export function EmptyState({ icon: Icon = Droplets, title = 'No records found', description, action }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        <Icon size={26} />
      </div>
      <h6 className="fw-bold text-dark mb-1">{title}</h6>
      {description && <p className="small text-muted mb-3 mx-auto" style={{ maxWidth: 420 }}>{description}</p>}
      {action}
    </div>
  );
}

export function ErrorAlert({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="alert alert-danger d-flex align-items-center justify-content-between gap-3 rounded-3 border-0 shadow-sm">
      <div className="d-flex align-items-center gap-2 small fw-medium">
        <AlertCircle size={18} className="flex-shrink-0" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn btn-sm btn-outline-danger rounded-pill px-3">
          Retry
        </button>
      )}
    </div>
  );
}
