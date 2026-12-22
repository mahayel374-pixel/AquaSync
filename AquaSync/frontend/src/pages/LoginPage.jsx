import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Droplets, Eye, EyeOff, Lock, Mail, ArrowRight } from 'lucide-react';
import { useAuth, getRoleHomePath } from '../context/AuthContext';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setLoading(true);
    try {
      const profile = await login(email.trim(), password, remember);
      toast.success(`Welcome back, ${profile.name}!`);
      const from = location.state?.from?.pathname;
      if (from && from !== '/login' && from !== '/register') {
        navigate(from, { replace: true });
      } else {
        navigate(getRoleHomePath(profile.role), { replace: true });
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex" style={{ background: '#f4f8fb' }}>
      {/* Left branding panel */}
      <div
        className="d-none d-lg-flex flex-column justify-content-between p-5 text-white"
        style={{
          width: '44%',
          background: 'linear-gradient(150deg, #061826 0%, #0a2540 55%, #0b6e75 100%)',
        }}
      >
        <Link to="/" className="d-flex align-items-center gap-2 text-decoration-none text-white">
          <span className="brand-mark">
            <Droplets size={20} strokeWidth={2.4} />
          </span>
          <span className="brand-font fw-bold fs-4">AquaSentinel</span>
        </Link>

        <div>
          <h2 className="display-6 fw-bold mb-3">
            Turn community water-loss reports into trackable repairs.
          </h2>
          <p style={{ color: 'rgba(226, 240, 248, 0.8)' }}>
            Sign in to submit leakage reports, coordinate field dispatches, update repair progress,
            or manage staff accounts.
          </p>
        </div>

        <div className="small" style={{ color: 'rgba(186, 230, 253, 0.75)' }}>
          Role-based JWT security &bull; Residents, Coordinators, Field Technicians &amp; Admins
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-grow-1 d-flex align-items-center justify-content-center p-4">
        <div className="w-100" style={{ maxWidth: 440 }}>
          <div className="text-center d-lg-none mb-4">
            <Link to="/" className="d-inline-flex align-items-center gap-2 text-decoration-none text-dark">
              <span className="brand-mark">
                <Droplets size={20} />
              </span>
              <span className="brand-font fw-bold fs-4">AquaSentinel</span>
            </Link>
          </div>

          <div className="aqua-card-static p-4 p-sm-5">
            <h3 className="fw-bold mb-1" style={{ color: '#0a2540' }}>Sign in</h3>
            <p className="text-muted small mb-4">Enter your AquaSentinel credentials to continue.</p>

            {error && (
              <div className="alert alert-danger py-2 px-3 small border-0 mb-3">{error}</div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="mb-3">
                <label className="form-label-aqua">Email Address</label>
                <div className="input-group">
                  <span className="input-group-text bg-light border-end-0">
                    <Mail size={16} color="#64748b" />
                  </span>
                  <input
                    type="email"
                    className="form-control border-start-0"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label-aqua">Password</label>
                <div className="input-group">
                  <span className="input-group-text bg-light border-end-0">
                    <Lock size={16} color="#64748b" />
                  </span>
                  <input
                    type={showPw ? 'text' : 'password'}
                    className="form-control border-start-0 border-end-0"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="input-group-text bg-light border-start-0"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label="Toggle password visibility"
                  >
                    {showPw ? <EyeOff size={16} color="#64748b" /> : <Eye size={16} color="#64748b" />}
                  </button>
                </div>
              </div>

              <div className="d-flex align-items-center justify-content-between mb-4">
                <div className="form-check">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="rememberMe"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                  />
                  <label className="form-check-label small text-secondary" htmlFor="rememberMe">
                    Keep me signed in
                  </label>
                </div>
                <Link to="/" className="small text-decoration-none" style={{ color: '#0d8a93' }}>
                  Back to Home
                </Link>
              </div>

              <button type="submit" disabled={loading} className="btn-aqua w-100 py-2">
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm" role="status" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign In <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            <div className="text-center mt-4 small text-muted">
              New resident?{' '}
              <Link to="/register" className="fw-semibold text-decoration-none" style={{ color: '#0d8a93' }}>
                Create a Reporter account
              </Link>
            </div>
          </div>

          <div className="mt-3 p-3 rounded-3 border bg-white small text-muted">
            <div className="fw-semibold text-dark mb-1">Staff Account Notice</div>
            Coordinator and Technician accounts (<code>@aquasync.com</code>) are provisioned by
            an Administrator. Public self-registration creates a Resident Reporter account.
          </div>
        </div>
      </div>
    </div>
  );
}
