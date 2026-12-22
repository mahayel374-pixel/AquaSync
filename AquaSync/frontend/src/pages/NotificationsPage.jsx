import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import { EmptyState, ErrorAlert, LoadingState } from '../components/CommonUI';
import { notificationsApi } from '../api/services';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatDateTime, formatEnumLabel } from '../utils/format';

export default function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await notificationsApi.getAll();
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load notifications.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleMarkAll = async () => {
    try {
      await notificationsApi.markAllRead();
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      toast.success('All notifications marked as read.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleOpen = async (n) => {
    try {
      if (!n.isRead) {
        await notificationsApi.markRead(n.id);
        setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)));
      }
    } catch {
      // ignore
    }
    if (n.issueId) navigate(`/issues/${n.issueId}`);
  };

  const unreadCount = items.filter((i) => !i.isRead).length;

  return (
    <AppLayout
      title="Notifications"
      subtitle="Status updates, dispatches, resolutions, and alerts"
      actions={
        unreadCount > 0 && (
          <button type="button" onClick={handleMarkAll} className="btn-aqua-outline btn-sm">
            <CheckCheck size={15} /> Mark All Read ({unreadCount})
          </button>
        )
      }
    >
      <ErrorAlert message={error} onRetry={load} />
      <div className="aqua-card-static">
        {loading ? (
          <LoadingState message="Loading notifications..." />
        ) : items.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No notifications yet"
            description="Activity alerts for your reports, assignments, and resolutions will show up here."
          />
        ) : (
          <div>
            {items.map((n) => (
              <div
                key={n.id}
                onClick={() => handleOpen(n)}
                className={`notif-item d-flex flex-wrap justify-content-between align-items-start gap-2 px-4 py-3 ${
                  !n.isRead ? 'unread' : ''
                }`}
              >
                <div className="min-w-0">
                  <div className="d-flex align-items-center gap-2 mb-1">
                    {!n.isRead && (
                      <span
                        className="rounded-circle"
                        style={{ width: 8, height: 8, background: '#0d8a93', display: 'inline-block' }}
                      />
                    )}
                    <span className="fw-bold small text-dark">{n.title}</span>
                    <span className="badge bg-light text-secondary border" style={{ fontSize: 10 }}>
                      {formatEnumLabel(n.type)}
                    </span>
                  </div>
                  <div className="small text-secondary">{n.message}</div>
                </div>
                <span className="small text-muted flex-shrink-0">{formatDateTime(n.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
