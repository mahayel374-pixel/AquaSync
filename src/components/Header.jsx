import React from "react";

export default function Header({ reporterLabel = "Reporter #1", onRefresh, loading, onLogout }) {
  return (
    <header className="aqua-navbar">
      <div className="aqua-navbar-inner">
        <div className="aqua-brand">
          <div className="aqua-logo-box">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
            </svg>
          </div>
          <div>
            <div className="aqua-brand-title">AquaSync</div>
            <div className="aqua-brand-sub">REPORTER PORTAL</div>
          </div>
        </div>

        <div className="aqua-nav-actions">
          <div className="aqua-user-pill">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
            <span>{reporterLabel}</span>
          </div>

          <button type="button" className="aqua-btn-refresh" onClick={onRefresh} disabled={loading}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M21 12a9 9 0 1 1-2.64-6.36" />
              <polyline points="21 3 21 9 15 9" />
            </svg>
            <span>{loading ? "Refreshing..." : "Refresh"}</span>
          </button>

          <button type="button" className="aqua-btn-logout" onClick={onLogout}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}