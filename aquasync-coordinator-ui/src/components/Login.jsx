import { useState } from "react";
import api from "../api/axiosConfig";

function Login({ onLoginSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await api.post("/api/auth/login", { email, password });
      const { token, userId, name, role } = response.data;

      if (role !== "COORDINATOR") {
        setError("Access denied. Only Coordinators can sign in here.");
        setLoading(false);
        return;
      }

      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify({ userId, name, email, role }));
      onLoginSuccess({ userId, name, email, role });
    } catch (err) {
      setError(
        err.response?.data?.error || "Login failed. Check your backend and credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: "400px", margin: "80px auto", padding: "24px", border: "1px solid #ddd", borderRadius: "8px", fontFamily: "sans-serif" }}>
      <h2 style={{ marginBottom: "8px" }}>AquaSync Coordinator</h2>
      <p style={{ color: "#555", marginBottom: "20px" }}>Sign in to manage water issues.</p>

      {error && (
        <div style={{ background: "#ffe6e6", color: "#b30000", padding: "10px", borderRadius: "4px", marginBottom: "14px" }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: "14px" }}>
          <label style={{ display: "block", marginBottom: "4px" }}>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{ width: "100%", padding: "8px", boxSizing: "border-box" }}
          />
        </div>

        <div style={{ marginBottom: "18px" }}>
          <label style={{ display: "block", marginBottom: "4px" }}>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{ width: "100%", padding: "8px", boxSizing: "border-box" }}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          style={{ width: "100%", padding: "10px", background: "#0077b6", color: "#fff", border: "none", borderRadius: "4px", cursor: "pointer" }}
        >
          {loading ? "Signing in..." : "Login"}
        </button>
      </form>
    </div>
  );
}

export default Login;