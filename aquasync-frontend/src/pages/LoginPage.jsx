import { useState } from "react";
import api from "../api/axiosClient";

function LoginPage({ onLoginSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const toggleMode = () => {
    setIsRegister((prev) => !prev);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const payload = isRegister ? { name, email, password } : { email, password };

      const response = await api.post(endpoint, payload);
      const { token, userId, name: userName, email: userEmail, role } = response.data;

      localStorage.setItem("token", token);
      localStorage.setItem(
        "user",
        JSON.stringify({ userId, name: userName, email: userEmail || email, role })
      );
      onLoginSuccess({ userId, name: userName, email: userEmail || email, role });
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          (isRegister
            ? "Registration failed. Please check your details and try again."
            : "Invalid email or password. Check your backend and credentials.")
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <header style={styles.navbar}>
        <div style={styles.navBrand}>
          <div style={styles.navLogoBox}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
            </svg>
          </div>
          <div>
            <div style={styles.navTitle}>AquaSync</div>
            <div style={styles.navSubtitle}>WATER LOSS COMMAND CENTER</div>
          </div>
        </div>
        <div style={styles.navBadge}>{isRegister ? "Create Account" : "Sign In"}</div>
      </header>

      <main style={styles.main}>
        <div style={styles.headingWrap}>
          <h1 style={styles.pageTitle}>
            {isRegister ? "Create your account" : "Welcome to AquaSync"}
          </h1>
          <p style={styles.pageSubtitle}>
            {isRegister
              ? "Enter your details below to get started."
              : "Sign in with your email and password to continue."}
          </p>
        </div>

        <div style={styles.card}>
          <div style={styles.cardTopAccent} />
          <div style={styles.cardBody}>
            {error && (
              <div style={styles.errorBox}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              {isRegister && (
                <div style={styles.field}>
                  <label style={styles.label}>Full name</label>
                  <div style={styles.inputWrap}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={styles.inputIcon}>
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your full name"
                      required
                      style={styles.input}
                    />
                  </div>
                </div>
              )}

              <div style={styles.field}>
                <label style={styles.label}>Email address</label>
                <div style={styles.inputWrap}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={styles.inputIcon}>
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={isRegister ? "Enter your personal email" : "Enter your email"}
                    required
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Password</label>
                <div style={styles.inputWrap}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={styles.inputIcon}>
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    minLength={isRegister ? 6 : undefined}
                    style={styles.input}
                  />
                </div>
              </div>

              <button type="submit" disabled={loading} style={styles.submitBtn}>
                {loading
                  ? isRegister
                    ? "Creating account..."
                    : "Signing in..."
                  : isRegister
                  ? "Create Account"
                  : "Sign In"}
              </button>
            </form>

            <div style={styles.switchRow}>
              <span style={styles.switchText}>
                {isRegister ? "Already have an account?" : "New here?"}
              </span>
              <button type="button" onClick={toggleMode} style={styles.switchBtn}>
                {isRegister ? "Sign in" : "Create an account"}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

const styles = {
  page: {
    width: "100%",
    minHeight: "100vh",
    backgroundColor: "#f1f5f9",
    display: "flex",
    flexDirection: "column",
    fontFamily: "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  },
  navbar: {
    width: "100%",
    backgroundColor: "#0f172a",
    padding: "14px 32px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    boxShadow: "0 2px 10px rgba(15, 23, 42, 0.15)",
    boxSizing: "border-box",
  },
  navBrand: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },
  navLogoBox: {
    width: "40px",
    height: "40px",
    borderRadius: "10px",
    backgroundColor: "rgba(56, 189, 248, 0.14)",
    border: "1px solid rgba(56, 189, 248, 0.35)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  navTitle: {
    color: "#ffffff",
    fontSize: "1.15rem",
    fontWeight: 700,
    lineHeight: 1.2,
  },
  navSubtitle: {
    color: "#94a3b8",
    fontSize: "0.68rem",
    letterSpacing: "0.08em",
    fontWeight: 600,
  },
  navBadge: {
    color: "#bae6fd",
    backgroundColor: "rgba(14, 165, 233, 0.15)",
    border: "1px solid rgba(56, 189, 248, 0.3)",
    padding: "6px 14px",
    borderRadius: "999px",
    fontSize: "0.78rem",
    fontWeight: 600,
  },
  main: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: "40px 20px",
  },
  headingWrap: {
    textAlign: "center",
    maxWidth: "460px",
    marginBottom: "24px",
  },
  pageTitle: {
    fontSize: "1.75rem",
    fontWeight: 800,
    color: "#0f172a",
    margin: "0 0 8px",
  },
  pageSubtitle: {
    fontSize: "0.92rem",
    color: "#64748b",
    lineHeight: 1.5,
    margin: 0,
  },
  card: {
    width: "100%",
    maxWidth: "430px",
    backgroundColor: "#ffffff",
    borderRadius: "14px",
    overflow: "hidden",
    boxShadow: "0 12px 30px rgba(15, 23, 42, 0.08)",
    border: "1px solid #e2e8f0",
  },
  cardTopAccent: {
    height: "4px",
    width: "100%",
    background: "linear-gradient(90deg, #0284c7 0%, #38bdf8 100%)",
  },
  cardBody: {
    padding: "28px",
  },
  errorBox: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    backgroundColor: "#fef2f2",
    border: "1px solid #fecaca",
    color: "#b91c1c",
    padding: "10px 12px",
    borderRadius: "8px",
    fontSize: "0.84rem",
    marginBottom: "18px",
    fontWeight: 500,
  },
  field: {
    marginBottom: "16px",
  },
  label: {
    display: "block",
    fontSize: "0.82rem",
    fontWeight: 600,
    color: "#334155",
    marginBottom: "6px",
  },
  inputWrap: {
    position: "relative",
    display: "flex",
    alignItems: "center",
  },
  inputIcon: {
    position: "absolute",
    left: "12px",
    pointerEvents: "none",
  },
  input: {
    width: "100%",
    padding: "11px 12px 11px 38px",
    borderRadius: "8px",
    border: "1px solid #cbd5e1",
    backgroundColor: "#ffffff",
    color: "#0f172a",
    fontSize: "0.92rem",
    outline: "none",
    boxSizing: "border-box",
  },
  submitBtn: {
    width: "100%",
    marginTop: "8px",
    padding: "12px",
    borderRadius: "8px",
    border: "none",
    background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
    color: "#ffffff",
    fontSize: "0.95rem",
    fontWeight: 700,
    cursor: "pointer",
    boxShadow: "0 4px 12px rgba(2, 132, 199, 0.25)",
  },
  switchRow: {
    marginTop: "18px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "6px",
  },
  switchText: {
    fontSize: "0.85rem",
    color: "#64748b",
  },
  switchBtn: {
    background: "none",
    border: "none",
    padding: 0,
    fontSize: "0.85rem",
    fontWeight: 700,
    color: "#0284c7",
    cursor: "pointer",
  },
};

export default LoginPage;