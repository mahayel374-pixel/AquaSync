import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Users, RefreshCw } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import { EmptyState, ErrorAlert, LoadingState } from '../components/CommonUI';
import { adminApi } from '../api/services';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { formatEnumLabel, getInitials } from '../utils/format';

export default function AdminUsersPage() {
  const toast = useToast();
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('COORDINATOR');
  const [creating, setCreating] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.getUsers();
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load users.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!email.trim().toLowerCase().endsWith('@aquasync.com')) {
      toast.warning('Staff email must end with @aquasync.com.');
      return;
    }
    setCreating(true);
    try {
      await adminApi.createStaff({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        role,
      });
      toast.success(`${formatEnumLabel(role)} account created!`);
      setName('');
      setEmail('');
      setPassword('');
      await load();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to create staff account.'));
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (u) => {
    if (u.id === currentUser?.userId) {
      toast.warning('You cannot delete your own active admin account.');
      return;
    }
    if (!window.confirm(`Delete user "${u.name}" (${u.email})?`)) return;
    try {
      await adminApi.deleteUser(u.id);
      toast.success('User deleted.');
      await load();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not delete user (they may own linked records).'));
    }
  };

  return (
    <AppLayout
      title="Admin — User & Staff Management"
      subtitle="Provision Coordinator and Field Technician accounts (@aquasync.com)"
      actions={
        <button type="button" onClick={load} className="btn-aqua-outline btn-sm">
          <RefreshCw size={15} /> Refresh
        </button>
      }
    >
      <ErrorAlert message={error} onRetry={load} />

      <div className="row g-4">
        <div className="col-lg-4">
          <div className="aqua-card-static">
            <div className="aqua-card-header">
              <div className="d-flex align-items-center gap-2">
                <Plus size={18} color="#0d8a93" />
                <h6 className="mb-0 fw-bold">Create Staff Account</h6>
              </div>
            </div>
            <form onSubmit={handleCreate} className="aqua-card-body">
              <div className="mb-3">
                <label className="form-label-aqua">Full Name *</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="e.g., Arjun Kumar"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="mb-3">
                <label className="form-label-aqua">Staff Email (@aquasync.com) *</label>
                <input
                  type="email"
                  className="form-control form-control-sm"
                  placeholder="name@aquasync.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="mb-3">
                <label className="form-label-aqua">Temporary Password *</label>
                <input
                  type="password"
                  className="form-control form-control-sm"
                  placeholder="Min 6 characters"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <div className="mb-4">
                <label className="form-label-aqua">Role *</label>
                <select
                  className="form-select form-select-sm"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="COORDINATOR">Coordinator</option>
                  <option value="TECHNICIAN">Field Technician</option>
                </select>
              </div>
              <button type="submit" disabled={creating} className="btn-aqua w-100">
                {creating ? 'Creating...' : 'Create Staff Account'}
              </button>
            </form>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="aqua-card-static">
            <div className="aqua-card-header">
              <div className="d-flex align-items-center gap-2">
                <Users size={18} color="#0d8a93" />
                <h6 className="mb-0 fw-bold">All Accounts ({users.length})</h6>
              </div>
            </div>
            {loading ? (
              <LoadingState message="Loading users..." />
            ) : users.length === 0 ? (
              <EmptyState title="No users found" />
            ) : (
              <div className="table-responsive">
                <table className="aqua-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th className="text-end">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <div className="avatar-circle" style={{ width: 32, height: 32, fontSize: 12 }}>
                              {getInitials(u.name)}
                            </div>
                            <span className="fw-semibold">{u.name}</span>
                          </div>
                        </td>
                        <td className="small text-secondary">{u.email}</td>
                        <td>
                          <span
                            className={`status-badge ${
                              u.role === 'ADMIN'
                                ? 'status-REOPENED'
                                : u.role === 'COORDINATOR'
                                ? 'status-ACCEPTED'
                                : u.role === 'TECHNICIAN'
                                ? 'status-IN_PROGRESS'
                                : 'status-OPEN'
                            }`}
                          >
                            {formatEnumLabel(u.role)}
                          </span>
                        </td>
                        <td className="text-end">
                          <button
                            type="button"
                            disabled={u.id === currentUser?.userId}
                            onClick={() => handleDelete(u)}
                            className="btn btn-sm btn-outline-danger rounded-3 py-1 px-2"
                            title="Delete user"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
