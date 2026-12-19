import { useEffect, useState } from "react";
import api from "../api/axiosClient";
import ProfileMenu from "../components/ProfileMenu";
import {
  Droplets,
  Users,
  Wrench,
  UserPlus,
  RefreshCw,
  LogOut,
  Trash2,
  Search,
  X,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

export default function AdminDashboard({ user, onLogout }) {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("COORDINATOR");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hoveredRow, setHoveredRow] = useState(null);

  const loadUsers = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await api.get("/api/admin/users");
      setUsers(Array.isArray(res.data) ? res.data : []);
    } catch {
      setError("Failed to load accounts.");
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      await api.post("/api/admin/users", { name, email, password, role });
      setSuccess(`${role} account created successfully.`);
      setName("");
      setEmail("");
      setPassword("");
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.error || "Could not create account.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    setError("");
    setSuccess("");
    try {
      await api.delete(`/api/admin/users/${id}`);
      setSuccess(`Account #${id} removed.`);
      loadUsers();
    } catch {
      setError("Could not delete account.");
    }
  };

  const coordinatorsCount = users.filter((u) => u.role === "COORDINATOR").length;
  const techniciansCount = users.filter((u) => u.role === "TECHNICIAN").length;

  const staff = users
    .filter((u) => u.role === "COORDINATOR" || u.role === "TECHNICIAN")
    .filter((u) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.role?.toLowerCase().includes(q)
      );
    });

  const getRoleBadgeStyle = (userRole) =>
    userRole === "COORDINATOR"
      ? {
          backgroundColor: "#e0f2fe",
          color: "#0369a1",
          border: "1px solid #bae6fd",
        }
      : {
          backgroundColor: "#ccfbf1",
          color: "#0f766e",
          border: "1px solid #99f6e4",
        };

  return (
    <div style={styles.page}>
      {/* Ocean Gradient Navbar */}
      <header style={styles.navbar}>
        <div style={styles.navInner}>
          <div style={styles.navBrand}>
            <div style={styles.logoBox}>
              <Droplets size={22} color="#38bdf8" />
            </div>
            <div>
              <div style={styles.navTitle}>AquaSync</div>
              <div style={styles.navSubtitle}>Admin Management Portal</div>
            </div>
          </div>

          <div style={styles.navRight}>
            <ProfileMenu user={user} />
            <button
              onClick={() => loadUsers(true)}
              disabled={refreshing}
              style={styles.refreshBtn}
            >
              <RefreshCw
                size={15}
                style={{
                  transform: refreshing ? "rotate(360deg)" : "none",
                  transition: "transform 0.5s ease",
                }}
              />
              {refreshing ? "Syncing..." : "Refresh"}
            </button>
            <button onClick={onLogout} style={styles.logoutBtn}>
              <LogOut size={15} />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main style={styles.main}>
        {/* Hero Header */}
        <section>
          <h1 style={styles.heroTitle}>Staff & Access Management</h1>
          <p style={styles.heroSubtitle}>
            Create and manage verified @aquasync.com coordinator and technician accounts.
          </p>
        </section>

        {/* Dismissible Alerts */}
        {error && (
          <div style={styles.errorBox}>
            <div style={styles.alertContent}>
              <AlertTriangle size={17} />
              <span>{error}</span>
            </div>
            <button onClick={() => setError("")} style={styles.alertClose}>
              <X size={15} />
            </button>
          </div>
        )}
        {success && (
          <div style={styles.successBox}>
            <div style={styles.alertContent}>
              <CheckCircle2 size={17} />
              <span>{success}</span>
            </div>
            <button onClick={() => setSuccess("")} style={styles.alertClose}>
              <X size={15} />
            </button>
          </div>
        )}

        {/* KPI Cards */}
        <div style={styles.statsRow}>
          <div style={{ ...styles.statCard, borderTop: "4px solid #0284c7" }}>
            <div style={{ ...styles.iconWrap, backgroundColor: "#e0f2fe" }}>
              <Users size={24} color="#0284c7" />
            </div>
            <div>
              <div style={styles.statLabel}>COORDINATORS</div>
              <div style={styles.statValue}>{coordinatorsCount}</div>
            </div>
          </div>

          <div style={{ ...styles.statCard, borderTop: "4px solid #0d9488" }}>
            <div style={{ ...styles.iconWrap, backgroundColor: "#ccfbf1" }}>
              <Wrench size={24} color="#0f766e" />
            </div>
            <div>
              <div style={styles.statLabel}>TECHNICIANS</div>
              <div style={styles.statValue}>{techniciansCount}</div>
            </div>
          </div>
        </div>

        {/* Create Staff Card */}
        <div style={styles.card}>
          <div style={styles.cardHeader}>
            <UserPlus size={19} color="#0284c7" />
            <div>
              <h2 style={styles.cardTitle}>Create Coordinator or Technician</h2>
              <p style={styles.cardSub}>
                New accounts are immediately active for login.
              </p>
            </div>
          </div>

          <form onSubmit={handleCreate} style={styles.formGrid}>
            <input
              placeholder="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              style={styles.input}
            />
            <input
              type="email"
              placeholder="Email (@aquasync.com)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={styles.input}
            />
            <input
              type="password"
              placeholder="Password (min 6 chars)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              style={styles.input}
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              style={styles.input}
            >
              <option value="COORDINATOR">COORDINATOR</option>
              <option value="TECHNICIAN">TECHNICIAN</option>
            </select>
            <button type="submit" disabled={loading} style={styles.primaryBtn}>
              <UserPlus size={16} />
              {loading ? "Creating..." : "Create Account"}
            </button>
          </form>
        </div>

        {/* Staff Directory Table */}
        <div style={styles.card}>
          <div style={styles.tableTopRow}>
            <div>
              <h2 style={styles.cardTitle}>Coordinators & Technicians</h2>
              <p style={styles.cardSub}>
                {staff.length} {staff.length === 1 ? "account" : "accounts"} shown
              </p>
            </div>

            <div style={styles.searchWrap}>
              <Search size={16} color="#64748b" />
              <input
                type="text"
                placeholder="Search name, email, or role..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={styles.searchInput}
              />
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>ID</th>
                  <th style={styles.th}>Name</th>
                  <th style={styles.th}>Email</th>
                  <th style={styles.th}>Role</th>
                  <th style={{ ...styles.th, textAlign: "right" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {staff.map((u) => (
                  <tr
                    key={u.id}
                    onMouseEnter={() => setHoveredRow(u.id)}
                    onMouseLeave={() => setHoveredRow(null)}
                    style={{
                      backgroundColor: hoveredRow === u.id ? "#f8fafc" : "#ffffff",
                      transition: "background-color 0.15s ease",
                    }}
                  >
                    <td style={{ ...styles.td, fontWeight: 700, color: "#0f172a" }}>
                      #{u.id}
                    </td>
                    <td style={{ ...styles.td, fontWeight: 600 }}>{u.name}</td>
                    <td style={{ ...styles.td, color: "#475569" }}>{u.email}</td>
                    <td style={styles.td}>
                      <span
                        style={{
                          ...styles.roleBadge,
                          ...getRoleBadgeStyle(u.role),
                        }}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td style={{ ...styles.td, textAlign: "right" }}>
                      <button
                        onClick={() => handleDelete(u.id)}
                        style={styles.deleteBtn}
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {staff.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      style={{
                        ...styles.td,
                        textAlign: "center",
                        color: "#64748b",
                        padding: "32px 12px",
                      }}
                    >
                      {search
                        ? "No matching staff accounts found."
                        : "No staff accounts yet. Create one above."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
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
    background: "#f1f5f9",
    fontFamily: "Inter, system-ui, -apple-system, sans-serif",
    paddingBottom: "48px",
  },
  navbar: {
    background: "linear-gradient(135deg, #0f172a 0%, #0c4a6e 100%)",
    color: "#fff",
    padding: "14px 24px",
    boxShadow: "0 4px 20px rgba(15, 23, 42, 0.15)",
    position: "sticky",
    top: 0,
    zIndex: 10,
  },
  navInner: {
    maxWidth: "1180px",
    margin: "0 auto",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    flexWrap: "wrap",
  },
  navBrand: { display: "flex", alignItems: "center", gap: "12px" },
  logoBox: {
    width: "40px",
    height: "40px",
    borderRadius: "10px",
    backgroundColor: "rgba(56, 189, 248, 0.15)",
    border: "1px solid rgba(56, 189, 248, 0.3)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  navTitle: { fontSize: "1.18rem", fontWeight: 800, letterSpacing: "-0.02em" },
  navSubtitle: {
    fontSize: "0.7rem",
    color: "#bae6fd",
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    fontWeight: 500,
  },
  navRight: { display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" },
  refreshBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    background: "#0284c7",
    color: "#fff",
    border: "none",
    padding: "7px 14px",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: 600,
    fontSize: "0.82rem",
    boxShadow: "0 2px 6px rgba(2, 132, 199, 0.35)",
  },
  logoutBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    background: "rgba(220, 38, 38, 0.85)",
    color: "#fff",
    border: "1px solid rgba(248, 113, 113, 0.45)",
    padding: "7px 14px",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: 600,
    fontSize: "0.82rem",
  },
  main: {
    maxWidth: "1180px",
    margin: "0 auto",
    padding: "28px 24px 0",
    display: "flex",
    flexDirection: "column",
    gap: "20px",
  },
  heroTitle: {
    margin: 0,
    fontSize: "1.65rem",
    fontWeight: 800,
    color: "#0f172a",
    letterSpacing: "-0.02em",
  },
  heroSubtitle: {
    margin: "4px 0 0",
    fontSize: "0.94rem",
    color: "#64748b",
  },
  statsRow: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
    gap: "18px",
  },
  statCard: {
    background: "#fff",
    padding: "22px 24px",
    borderRadius: "14px",
    display: "flex",
    alignItems: "center",
    gap: "16px",
    boxShadow: "0 4px 14px rgba(15, 23, 42, 0.05)",
  },
  iconWrap: {
    width: "50px",
    height: "50px",
    borderRadius: "12px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  statLabel: {
    fontSize: "0.78rem",
    fontWeight: 600,
    color: "#64748b",
    letterSpacing: "0.04em",
  },
  statValue: {
    fontSize: "2rem",
    fontWeight: 800,
    color: "#0f172a",
    lineHeight: 1.15,
    marginTop: "2px",
  },
  card: {
    background: "#fff",
    padding: "24px",
    borderRadius: "14px",
    boxShadow: "0 4px 14px rgba(15, 23, 42, 0.05)",
  },
  cardHeader: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginBottom: "18px",
  },
  cardTitle: {
    margin: 0,
    fontSize: "1.1rem",
    fontWeight: 700,
    color: "#0f172a",
  },
  cardSub: {
    margin: "2px 0 0",
    fontSize: "0.82rem",
    color: "#64748b",
  },
  formGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: "12px",
  },
  input: {
    padding: "10px 12px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    fontSize: "0.9rem",
    color: "#0f172a",
    backgroundColor: "#f8fafc",
    outline: "none",
  },
  primaryBtn: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "6px",
    background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
    color: "#fff",
    border: "none",
    borderRadius: "8px",
    padding: "10px 16px",
    fontWeight: 700,
    fontSize: "0.88rem",
    cursor: "pointer",
    boxShadow: "0 2px 8px rgba(2, 132, 199, 0.25)",
  },
  errorBox: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    background: "#fef2f2",
    border: "1px solid #fecaca",
    color: "#b91c1c",
    padding: "10px 14px",
    borderRadius: "10px",
    fontSize: "0.88rem",
    fontWeight: 500,
  },
  successBox: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    background: "#f0fdf4",
    border: "1px solid #bbf7d0",
    color: "#15803d",
    padding: "10px 14px",
    borderRadius: "10px",
    fontSize: "0.88rem",
    fontWeight: 500,
  },
  alertContent: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  alertClose: {
    background: "transparent",
    border: "none",
    color: "inherit",
    cursor: "pointer",
    display: "flex",
    padding: "2px",
  },
  tableTopRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    flexWrap: "wrap",
    marginBottom: "16px",
  },
  searchWrap: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    backgroundColor: "#f8fafc",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    padding: "7px 12px",
    minWidth: "240px",
  },
  searchInput: {
    border: "none",
    outline: "none",
    background: "transparent",
    fontSize: "0.86rem",
    color: "#0f172a",
    width: "100%",
  },
  table: { width: "100%", borderCollapse: "collapse" },
  th: {
    textAlign: "left",
    padding: "12px 10px",
    borderBottom: "2px solid #e2e8f0",
    fontSize: "0.75rem",
    fontWeight: 700,
    color: "#64748b",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
  },
  td: {
    padding: "14px 10px",
    borderBottom: "1px solid #f1f5f9",
    fontSize: "0.9rem",
    color: "#0f172a",
  },
  roleBadge: {
    display: "inline-block",
    padding: "4px 10px",
    borderRadius: "999px",
    fontSize: "0.73rem",
    fontWeight: 700,
    letterSpacing: "0.03em",
  },
  deleteBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    background: "#fef2f2",
    color: "#b91c1c",
    border: "1px solid #fecaca",
    padding: "6px 12px",
    borderRadius: "7px",
    cursor: "pointer",
    fontSize: "0.8rem",
    fontWeight: 600,
  },
};