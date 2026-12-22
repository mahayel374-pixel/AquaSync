import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Droplets,
  Globe2,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench,
  Clock,
  Camera,
} from 'lucide-react';
import { useAuth, getRoleHomePath } from '../context/AuthContext';

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="min-vh-100 d-flex flex-column bg-white">
      {/* Navigation */}
      <nav className="landing-nav sticky-top">
        <div className="container py-3 d-flex align-items-center justify-content-between">
          <Link to="/" className="d-flex align-items-center gap-2 text-decoration-none text-white">
            <span className="brand-mark">
              <Droplets size={20} strokeWidth={2.5} />
            </span>
            <span className="brand-font fw-bold fs-5">AquaSentinel</span>
          </Link>

          <div className="d-none d-md-flex align-items-center gap-4">
            <a href="#problem" className="text-white-50 text-decoration-none small fw-medium">
              The Problem
            </a>
            <a href="#how-it-works" className="text-white-50 text-decoration-none small fw-medium">
              How It Works
            </a>
            <a href="#features" className="text-white-50 text-decoration-none small fw-medium">
              Features
            </a>
            <a href="#sdg" className="text-white-50 text-decoration-none small fw-medium">
              SDG Alignment
            </a>
          </div>

          <div className="d-flex align-items-center gap-2 flex-shrink-0">
            {isAuthenticated ? (
              <Link to={getRoleHomePath(user?.role)} className="btn btn-info fw-semibold rounded-pill px-3 px-sm-4 btn-sm text-nowrap">
                Dashboard <ArrowRight size={15} className="ms-1" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline-light rounded-pill px-2 px-sm-3 btn-sm text-nowrap">
                  Sign In
                </Link>
                <Link to="/register" className="btn btn-info fw-semibold rounded-pill px-2 px-sm-3 btn-sm text-dark text-nowrap">
                  Report Issue
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero-section py-5">
        <div className="hero-grid-pattern" />
        <div className="container py-lg-5 position-relative">
          <div className="row align-items-center g-5">
            <div className="col-lg-7">
              <div
                className="d-inline-flex align-items-center gap-2 px-3 py-2 rounded-pill mb-4"
                style={{ background: 'rgba(34,211,238,0.14)', border: '1px solid rgba(34,211,238,0.35)' }}
              >
                <Droplets size={14} color="#67e8f9" />
                <span className="small fw-semibold" style={{ color: '#a5f3fc' }}>
                  Civic-Tech Water-Loss Reporting &amp; Response Platform
                </span>
              </div>

              <h1 className="display-4 fw-extrabold text-white mb-3 lh-sm">
                Turn community water-loss reports into{' '}
                <span style={{ color: '#22d3ee' }}>trackable repairs.</span>
              </h1>

              <p className="lead mb-4" style={{ color: 'rgba(226, 240, 248, 0.85)', maxWidth: 600 }}>
                AquaSentinel connects residents, service coordinators, and field technicians on a single
                transparent platform—so leaking taps, burst pipes, and overflowing tanks move rapidly from
                report to verified resolution.
              </p>

              <div className="d-flex flex-wrap gap-3 mb-4">
                <Link
                  to={isAuthenticated ? '/report' : '/register'}
                  className="btn btn-lg fw-semibold rounded-pill px-4 d-inline-flex align-items-center gap-2"
                  style={{ background: '#22d3ee', color: '#041d2e', border: 'none' }}
                >
                  Report Water Loss <ArrowRight size={18} />
                </Link>
                <Link
                  to="/login"
                  className="btn btn-lg btn-outline-light rounded-pill px-4 d-inline-flex align-items-center gap-2"
                >
                  Staff &amp; Citizen Login
                </Link>
              </div>

              <div className="d-flex flex-wrap gap-4 pt-2 small" style={{ color: 'rgba(186,230,253,0.9)' }}>
                <span className="d-inline-flex align-items-center gap-2">
                  <CheckCircle2 size={16} color="#22d3ee" /> GPS-tagged reporting
                </span>
                <span className="d-inline-flex align-items-center gap-2">
                  <CheckCircle2 size={16} color="#22d3ee" /> Duplicate detection
                </span>
                <span className="d-inline-flex align-items-center gap-2">
                  <CheckCircle2 size={16} color="#22d3ee" /> Verified repair evidence
                </span>
              </div>
            </div>

            <div className="col-lg-5">
              <div className="glass-panel p-4">
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <span className="fw-semibold text-white">End-to-End Accountability</span>
                  <span className="badge rounded-pill" style={{ background: 'rgba(34,211,238,0.2)', color: '#a5f3fc' }}>
                    Live Workflow
                  </span>
                </div>
                <div className="d-flex flex-column gap-3">
                  {[
                    { step: '01', title: 'Citizen Submits Report', desc: 'Location pin, category, severity, and photo.', color: '#38bdf8' },
                    { step: '02', title: 'Coordinator Triages', desc: 'Prioritizes, screens authenticity, links duplicates.', color: '#818cf8' },
                    { step: '03', title: 'Technician Dispatched', desc: 'Accepts job, inspects site, repairs with proof.', color: '#fb923c' },
                    { step: '04', title: 'Verified & Rated', desc: 'Evidence logged, reporter submits feedback.', color: '#34d399' },
                  ].map((item) => (
                    <div
                      key={item.step}
                      className="d-flex align-items-start gap-3 p-3 rounded-3"
                      style={{ background: 'rgba(255,255,255,0.06)' }}
                    >
                      <div
                        className="fw-bold rounded-3 px-2 py-1 small"
                        style={{ background: `${item.color}26`, color: item.color }}
                      >
                        {item.step}
                      </div>
                      <div>
                        <div className="fw-semibold text-white small">{item.title}</div>
                        <div style={{ fontSize: 12.5, color: 'rgba(226,240,248,0.75)' }}>{item.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section id="problem" className="py-5" style={{ background: '#f4f8fb' }}>
        <div className="container py-4">
          <div className="text-center mx-auto mb-5" style={{ maxWidth: 680 }}>
            <div className="text-uppercase fw-bold small mb-2" style={{ color: '#0d8a93', letterSpacing: '0.08em' }}>
              Why It Matters
            </div>
            <h2 className="fw-bold mb-3" style={{ color: '#0a2540' }}>
              Unreported and untracked leaks waste critical public water every day
            </h2>
            <p className="text-secondary mb-0">
              Cities lose significant treated water through aging distribution lines, leaking public taps,
              and overflowing storage tanks. Without a structured intake and dispatch loop, citizen calls
              get duplicated, delayed, or lost entirely.
            </p>
          </div>
          <div className="row g-4">
            {[
              { icon: Clock, title: 'Fragmented Reporting', desc: 'Phone calls and informal messages lack coordinates, severity context, and visible repair status.' },
              { icon: Users, title: 'Duplicate Dispatches', desc: 'Multiple residents reporting the same burst pipe can overwhelm crews without canonical issue linking.' },
              { icon: ShieldCheck, title: 'No Closure Accountability', desc: 'Without before/after evidence and reporter feedback, communities cannot verify whether repairs held.' },
            ].map((card, i) => (
              <div className="col-md-4" key={i}>
                <div className="aqua-card h-100 p-4">
                  <div className="stat-icon mb-3" style={{ background: '#e0f7fa', color: '#0b6e75' }}>
                    <card.icon size={22} />
                  </div>
                  <h5 className="fw-bold mb-2" style={{ color: '#0a2540' }}>{card.title}</h5>
                  <p className="text-secondary small mb-0">{card.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-5 bg-white">
        <div className="container py-4">
          <div className="text-center mx-auto mb-5" style={{ maxWidth: 640 }}>
            <div className="text-uppercase fw-bold small mb-2" style={{ color: '#0d8a93', letterSpacing: '0.08em' }}>
              Three Role Experiences
            </div>
            <h2 className="fw-bold" style={{ color: '#0a2540' }}>Built for everyone in the response chain</h2>
          </div>

          <div className="row g-4">
            {[
              {
                icon: MapPin,
                role: 'Residents & Reporters',
                color: '#0284c7',
                bg: '#f0f9ff',
                points: [
                  'Pin exact leak location with OpenStreetMap',
                  'Upload supporting photo with EXIF timestamp support',
                  'Track live status timeline from open to resolved',
                  'Rate completed repairs and verify evidence',
                ],
              },
              {
                icon: BarChart3,
                role: 'Service Coordinators',
                color: '#0d8a93',
                bg: '#f0fbfc',
                points: [
                  'Prioritize issues by severity, zone, and critical facilities',
                  'Identify & link duplicate reports to canonical issues',
                  'Review rule-based authenticity screening signals',
                  'Dispatch available technicians with target due dates',
                ],
              },
              {
                icon: Wrench,
                role: 'Field Technicians',
                color: '#059669',
                bg: '#ecfdf5',
                points: [
                  'View only assigned work orders with directions',
                  'Follow validated flow: Accepted → Inspecting → In Progress',
                  'Upload completion evidence and detailed repair notes',
                  'Trigger instant reporter & coordinator updates',
                ],
              },
            ].map((item, idx) => (
              <div className="col-lg-4" key={idx}>
                <div className="aqua-card h-100 p-4 border-top border-4" style={{ borderTopColor: item.color }}>
                  <div className="stat-icon mb-3" style={{ background: item.bg, color: item.color }}>
                    <item.icon size={22} />
                  </div>
                  <h5 className="fw-bold mb-3" style={{ color: '#0a2540' }}>{item.role}</h5>
                  <ul className="list-unstyled d-flex flex-column gap-2 mb-0 small text-secondary">
                    {item.points.map((p, j) => (
                      <li key={j} className="d-flex align-items-start gap-2">
                        <CheckCircle2 size={16} color={item.color} className="flex-shrink-0 mt-1" />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Key Features */}
      <section id="features" className="py-5" style={{ background: '#f4f8fb' }}>
        <div className="container py-4">
          <div className="text-center mx-auto mb-5" style={{ maxWidth: 640 }}>
            <div className="text-uppercase fw-bold small mb-2" style={{ color: '#0d8a93', letterSpacing: '0.08em' }}>
              Platform Capabilities
            </div>
            <h2 className="fw-bold" style={{ color: '#0a2540' }}>Operational tools that drive faster fixes</h2>
          </div>

          <div className="row g-4">
            {[
              { icon: MapPin, title: 'GeoTrack Interactive Map', desc: 'OpenStreetMap view color-coded by priority and status with nearby duplicate suggestions.' },
              { icon: Sparkles, title: 'Smart Water Intelligence', desc: 'Rule-based water-loss estimates (clearly labeled), priority scoring, and recommended SLA targets.' },
              { icon: ShieldCheck, title: 'Authenticity Screening', desc: 'Transparent rule-based risk signals (HIGH/MEDIUM/LOW) assisting human coordinator review.' },
              { icon: Camera, title: 'Photo Evidence & EXIF', desc: 'Before/after photography stored with repair notes to verify every closure transparently.' },
              { icon: BarChart3, title: 'Service Performance Analytics', desc: 'Live breakdown by category, status, priority, recurring hotspots, closure rate, and response time.' },
              { icon: Users, title: 'Technician Availability Control', desc: 'Live workload metrics preventing dispatch conflicts to already-busy field engineers.' },
            ].map((f, i) => (
              <div className="col-md-6 col-lg-4" key={i}>
                <div className="aqua-card h-100 p-4">
                  <div className="d-flex align-items-center gap-3 mb-2">
                    <div className="stat-icon" style={{ width: 40, height: 40, background: '#e0f7fa', color: '#0b6e75' }}>
                      <f.icon size={19} />
                    </div>
                    <h6 className="fw-bold mb-0" style={{ color: '#0a2540' }}>{f.title}</h6>
                  </div>
                  <p className="small text-secondary mb-0">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SDG Alignment */}
      <section id="sdg" className="py-5 bg-white">
        <div className="container py-4">
          <div className="row g-4 align-items-center">
            <div className="col-lg-5">
              <div className="text-uppercase fw-bold small mb-2" style={{ color: '#0d8a93', letterSpacing: '0.08em' }}>
                Global Impact Alignment
              </div>
              <h2 className="fw-bold mb-3" style={{ color: '#0a2540' }}>Advancing UN SDG 6 &amp; SDG 11</h2>
              <p className="text-secondary mb-0">
                AquaSentinel supports sustainable municipal water governance by turning community
                observations into structured, auditable maintenance workflows.
              </p>
            </div>
            <div className="col-lg-7">
              <div className="row g-3">
                <div className="col-md-6">
                  <div className="p-4 rounded-4 h-100 text-white" style={{ background: 'linear-gradient(135deg, #0284c7, #0b6e75)' }}>
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <Droplets size={22} />
                      <span className="fw-bold fs-5">SDG 6</span>
                    </div>
                    <h6 className="fw-bold mb-2">Clean Water &amp; Sanitation</h6>
                    <p className="small mb-0" style={{ color: 'rgba(255,255,255,0.88)' }}>
                      Helps reduce avoidable water loss in public distribution networks through timely
                      reporting and prioritized leak repair coordination.
                    </p>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="p-4 rounded-4 h-100 text-white" style={{ background: 'linear-gradient(135deg, #0a2540, #0d8a93)' }}>
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <Globe2 size={22} />
                      <span className="fw-bold fs-5">SDG 11</span>
                    </div>
                    <h6 className="fw-bold mb-2">Sustainable Cities &amp; Communities</h6>
                    <p className="small mb-0" style={{ color: 'rgba(255,255,255,0.88)' }}>
                      Strengthens civic participation and resilient urban infrastructure with transparent
                      issue tracking and recurring hotspot analytics.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Footer */}
      <footer className="mt-auto py-5 text-white" style={{ background: '#061826' }}>
        <div className="container">
          <div className="row g-4 align-items-center pb-4 border-bottom border-secondary border-opacity-25">
            <div className="col-lg-8">
              <div className="d-flex align-items-center gap-2 mb-2">
                <span className="brand-mark">
                  <Droplets size={18} />
                </span>
                <span className="brand-font fw-bold fs-5">AquaSentinel</span>
              </div>
              <p className="small mb-0" style={{ color: '#94b8cf', maxWidth: 520 }}>
                "Turn community water-loss reports into trackable repairs." — Built with React, Spring Boot,
                Spring Security JWT, Spring Data JPA, MySQL, and OpenStreetMap.
              </p>
            </div>
            <div className="col-lg-4 d-flex justify-content-lg-end gap-2">
              <Link to="/login" className="btn btn-outline-light rounded-pill px-4 btn-sm">
                Sign In
              </Link>
              <Link to="/register" className="btn btn-info text-dark fw-semibold rounded-pill px-4 btn-sm">
                Get Started
              </Link>
            </div>
          </div>
          <div className="d-flex flex-wrap justify-content-between align-items-center pt-3 small" style={{ color: '#7092a8' }}>
            <span>&copy; {new Date().getFullYear()} AquaSentinel / AquaSync Platform</span>
            <span>All water-loss metrics are labeled rule-based estimates.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
