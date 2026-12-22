import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  BarChart3,
  ClipboardList,
  Droplets,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PlusCircle,
  ShieldAlert,
  Users,
  Wrench,
  X,
  CheckCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { notificationsApi } from '../api/services';
import { formatEnumLabel, formatRelativeTime, getInitials } from '../utils/format';

const NAV_CONFIG = {
  REPORTER: [
    { to: '/reporter/dashboard', label: 'My Dashboard', icon: LayoutDashboard },
    { to: '/report', label: 'Report Leakage', icon: PlusCircle },
    { to: '/map', label: 'GeoTrack Map', icon: MapPin },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ],
  COORDINATOR: [
    { to: '/coordinator/dashboard', label: 'Dashboard', icon: BarChart3 },
    { to: '/coordinator/issues', label: 'Issue Management', icon: ClipboardList },
    { to: '/coordinator/technicians', label: 'Technicians', icon: Users },
    { to: '/coordinator/verification', label: 'Verification Queue', icon: ShieldAlert },
    { to: '/map', label: 'GeoTrack Map', icon: MapPin },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ],
  TECHNICIAN: [
    { to: '/technician/dashboard', label: 'My Work Orders', icon: Wrench },
    { to: '/map', label: 'GeoTrack Map', icon: MapPin },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ],
  ADMIN: [
    { to: '/admin/users', label: 'User Management', icon: Users },
    { to: '/coordinator/dashboard', label: 'Service Analytics', icon: BarChart3 },
    { to: '/coordinator/issues', label: 'All Issues', icon: ClipboardList },
    { to: '/map', label: 'GeoTrack Map', icon: MapPin },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ],
};

export default function AppLayout({ title, subtitle, actions, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const notifRef = useRef(null);

  const navItems = NAV_CONFIG[user?.role] || NAV_CONFIG.REPORTER;

  const fetchUnread = async () => {
    try {
      const res = await notificationsApi.getUnreadCount();
      setUnreadCount(res.unreadCount || 0);
    } catch {
      // ignore background poll errors
    }
  };

  const loadNotifications = async () => {
    try {
      const data = await notificationsApi.getAll();
      setNotifications(Array.isArray(data) ? data.slice(0, 8) : []);
      setUnreadCount((data || []).filter((n) => !n.isRead).length);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchUnread();
    const timer = setInterval(fetchUnread, 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggleNotif = () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next) loadNotifications();
  };

  const handleNotifClick = async (n) => {
    try {
      if (!n.isRead) {
        await notificationsApi.markRead(n.id);
        setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)));
        setUnreadCount((c) => Math.max(0, c - 1));
      }
    } catch {
      // ignore
    }
    setNotifOpen(false);
    if (n.issueId) {
      navigate(`/issues/${n.issueId}`);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllRead();
      setNotifications((prev) => prev.map((x) => ({ ...x, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`app-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="d-flex align-items-center justify-content-between pe-2">
          <Link to="/" className="app-sidebar-brand flex-grow-1">
            <span className="brand-mark">
              <Droplets size={20} strokeWidth={2.4} />
            </span>
            <div>
              <div className="brand-font fw-bold fs-6 lh-1 text-white">AquaSentinel</div>
              <div style={{ fontSize: 11, color: '#8cc4d6', marginTop: 3 }}>
                Water Response Platform
              </div>
            </div>
          </Link>
          <button
            type="button"
            className="btn btn-link text-white d-lg-none p-2"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">{formatEnumLabel(user?.role)} Portal</div>
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={18} />
              <span>{label}</span>
              {to === '/notifications' && unreadCount > 0 && (
                <span className="badge rounded-pill bg-info text-dark ms-auto" style={{ fontSize: 11 }}>
                  {unreadCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="d-flex align-items-center gap-2 mb-3">
            <div className="avatar-circle">{getInitials(user?.name)}</div>
            <div className="min-w-0">
              <div className="small fw-semibold text-white text-truncate">{user?.name}</div>
              <div className="text-truncate" style={{ fontSize: 11.5, color: '#8cc4d6' }}>
                {user?.email}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="btn btn-sm w-100 d-flex align-items-center justify-content-center gap-2"
            style={{
              background: 'rgba(255,255,255,0.08)',
              color: '#e2f0f8',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: 10,
              padding: '8px 12px',
            }}
          >
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <div className="d-flex align-items-center gap-3 min-w-0">
            <button
              type="button"
              className="btn btn-light d-lg-none p-2 rounded-3"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <div className="min-w-0">
              <h5 className="mb-0 fw-bold text-truncate" style={{ color: '#0a2540' }}>
                {title || 'AquaSentinel'}
              </h5>
              {subtitle && (
                <div className="small text-muted text-truncate d-none d-sm-block">{subtitle}</div>
              )}
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            {actions}

            <div className="position-relative" ref={notifRef}>
              <button
                type="button"
                onClick={handleToggleNotif}
                className="btn btn-light rounded-circle position-relative d-inline-flex align-items-center justify-content-center"
                style={{ width: 40, height: 40, border: '1px solid #e2ecf3' }}
                aria-label="Notifications"
              >
                <Bell size={18} color="#0f2438" />
                {unreadCount > 0 && (
                  <span
                    className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger"
                    style={{ fontSize: 10 }}
                  >
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="notif-dropdown">
                  <div className="px-3 py-2 border-bottom d-flex align-items-center justify-content-between bg-light">
                    <span className="fw-bold small text-dark">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="btn btn-link btn-sm p-0 text-decoration-none d-inline-flex align-items-center gap-1"
                        style={{ fontSize: 12 }}
                      >
                        <CheckCheck size={14} /> Mark all read
                      </button>
                    )}
                  </div>
                  <div className="notif-list">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center small text-muted">You are all caught up!</div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => handleNotifClick(n)}
                          className={`notif-item ${!n.isRead ? 'unread' : ''}`}
                        >
                          <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                            <span className="fw-semibold small text-dark">{n.title}</span>
                            <span className="text-muted flex-shrink-0" style={{ fontSize: 11 }}>
                              {formatRelativeTime(n.createdAt)}
                            </span>
                          </div>
                          <div className="text-secondary" style={{ fontSize: 12, lineHeight: 1.4 }}>
                            {n.message}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="p-2 text-center border-top bg-white">
                    <Link
                      to="/notifications"
                      onClick={() => setNotifOpen(false)}
                      className="small fw-semibold text-decoration-none"
                      style={{ color: '#0d8a93' }}
                    >
                      View all notifications
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}
