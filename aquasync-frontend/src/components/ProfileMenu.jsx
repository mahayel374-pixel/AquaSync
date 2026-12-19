import { useState, useRef, useEffect } from "react";

export default function ProfileMenu({ user }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={menuRef} style={styles.wrap}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        style={styles.trigger}
      >
        <span>{user?.name || "Account"}</span>
        <span style={styles.arrow}>{open ? "▲" : "▼"}</span>
      </button>

      {open && (
        <div style={styles.dropdown}>
          <div style={styles.header}>ACCOUNT PROFILE</div>
          <div style={styles.row}>
            <div style={styles.label}>Name</div>
            <div style={styles.value}>{user?.name || "—"}</div>
          </div>
          <div style={styles.row}>
            <div style={styles.label}>Email</div>
            <div style={styles.value}>{user?.email || "—"}</div>
          </div>
          <div style={styles.row}>
            <div style={styles.label}>Role</div>
            <div style={styles.roleBadge}>{user?.role || "—"}</div>
          </div>
          <div style={{ ...styles.row, borderBottom: "none" }}>
            <div style={styles.label}>User ID</div>
            <div style={styles.value}>#{user?.userId || user?.id || "—"}</div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  wrap: { position: "relative", display: "inline-block" },
  trigger: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    background: "rgba(255,255,255,0.12)",
    color: "#ffffff",
    border: "1px solid rgba(255,255,255,0.2)",
    padding: "6px 14px",
    borderRadius: "999px",
    fontSize: "0.84rem",
    fontWeight: 600,
    cursor: "pointer",
  },
  arrow: { fontSize: "0.62rem", color: "#94a3b8" },
  dropdown: {
    position: "absolute",
    top: "calc(100% + 10px)",
    right: 0,
    width: "260px",
    backgroundColor: "#ffffff",
    color: "#0f172a",
    borderRadius: "12px",
    boxShadow: "0 12px 30px rgba(15, 23, 42, 0.2)",
    border: "1px solid #e2e8f0",
    overflow: "hidden",
    zIndex: 1000,
    textAlign: "left",
  },
  header: {
    backgroundColor: "#0f172a",
    color: "#bae6fd",
    padding: "10px 14px",
    fontSize: "0.7rem",
    fontWeight: 700,
    letterSpacing: "0.08em",
  },
  row: {
    padding: "10px 14px",
    borderBottom: "1px solid #f1f5f9",
  },
  label: {
    fontSize: "0.7rem",
    fontWeight: 600,
    color: "#64748b",
    textTransform: "uppercase",
    marginBottom: "2px",
  },
  value: {
    fontSize: "0.88rem",
    fontWeight: 600,
    color: "#0f172a",
    wordBreak: "break-word",
  },
  roleBadge: {
    display: "inline-block",
    backgroundColor: "#e0f2fe",
    color: "#0369a1",
    padding: "3px 10px",
    borderRadius: "999px",
    fontSize: "0.75rem",
    fontWeight: 700,
    marginTop: "2px",
  },
};