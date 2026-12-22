import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Droplets, Mail, Lock, User, ArrowRight } from 'lucide-react';
import { useAuth, getRoleHomePath } from '../context/AuthContext';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const validate = () => {
    const errs = {};
    if (!name.trim() || name.trim().length < 2) errs.name = 'Please enter your full name.';
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Please enter a valid email address.';
    } else if (email.trim().toLowerCase().endsWith('@aquasync.com')) {
      errs.email = '@aquasync.com emails are reserved for staff accounts.';
    }
    if (!password || password.length < 6) {
      errs.password = 'Password must be at least 6 characters.';
    }
    if (confirm !== password) {
      errs.confirm = 'Passwords do not match.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;

    setLoading(true);
    try {
      const profile = await register(name.trim(), email.trim(), password);
      toast.success('Account created! Welcome to AquaSentinel.');
      navigate(getRoleHomePath(profile.role), { replace: true });
    } catch (err) {
      const data = err.response?.data;
      if (data?.fieldErrors) setFieldErrors(data.fieldErrors);
      setError(extractErrorMessage(err, 'Registration failed.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center p-4" style={{ background: '#f4f8fb' }}>
      <div className="w-100" style={{ maxWidth: 480 }}>
        <div className="text-center mb-4">
          <Link to="/" className="d-inline-flex align-items-center gap-2 text-decoration-none text-dark">
            <span className="brand-mark">
              <Droplets size={20} />
            </span>
            <span className="brand-font fw-bold fs-4">AquaSentinel</span>
          </Link>
        </div>

        <div className="aqua-card-static p-4 p-sm-5">
          <h3 className="fw-bold mb-1" style={{ color: '#0a2540' }}>Create Resident Account</h3>
          <p className="text-muted small mb-4">
            Register to report water-loss issues and track repairs in your community.
          </p>

          {error && <div className="alert alert-danger py-2 px-3 small border-0 mb-3">{error}</div>}

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-3">
              <label className="form-label-aqua">Full Name</label>
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0">
                  <User size={16} color="#64748b" />
                </span>
                <input
                  type="text"
                  className={`form-control border-start-0 ${fieldErrors.name ? 'is-invalid' : ''}`}
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              {fieldErrors.name && <div className="text-danger small mt-1">{fieldErrors.name}</div>}
            </div>

            <div className="mb-3">
              <label className="form-label-aqua">Personal Email</label>
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0">
                  <Mail size={16} color="#64748b" />
                </span>
                <input
                  type="email"
                  className={`form-control border-start-0 ${fieldErrors.email ? 'is-invalid' : ''}`}
                  placeholder="you@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              {fieldErrors.email && <div className="text-danger small mt-1">{fieldErrors.email}</div>}
            </div>

            <div className="mb-3">
              <label className="form-label-aqua">Password</label>
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0">
                  <Lock size={16} color="#64748b" />
                </span>
                <input
                  type="password"
                  className={`form-control border-start-0 ${fieldErrors.password ? 'is-invalid' : ''}`}
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              {fieldErrors.password && <div className="text-danger small mt-1">{fieldErrors.password}</div>}
            </div>

            <div className="mb-4">
              <label className="form-label-aqua">Confirm Password</label>
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0">
                  <Lock size={16} color="#64748b" />
                </span>
                <input
                  type="password"
                  className={`form-control border-start-0 ${fieldErrors.confirm ? 'is-invalid' : ''}`}
                  placeholder="Re-enter password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </div>
              {fieldErrors.confirm && <div className="text-danger small mt-1">{fieldErrors.confirm}</div>}
            </div>

            <button type="submit" disabled={loading} className="btn-aqua w-100 py-2">
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm" role="status" />
                  Creating account...
                </>
              ) : (
                <>
                  Create Account <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <div className="text-center mt-4 small text-muted">
            Already have an account?{' '}
            <Link to="/login" className="fw-semibold text-decoration-none" style={{ color: '#0d8a93' }}>
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
