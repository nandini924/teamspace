import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/auth";
import { getErrorMessage } from "../../lib/api";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-hero">
        <span className="brand-logo">T</span>
        <h1>Plan, track and ship together.</h1>
        <p>TeamSpace brings your projects, tasks and conversations into one calm workspace.</p>
        <ul>
          <li>Workspaces with owner, admin and member roles</li>
          <li>Drag-and-drop task boards</li>
          <li>Comments, notifications and a live activity feed</li>
        </ul>
      </section>

      <section className="auth-panel">
        <form className="auth-card" onSubmit={onSubmit}>
          <h2>Welcome back</h2>
          <p className="muted">Log in to continue to your workspaces.</p>

          <label>Email</label>
          <input type="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <label>Password</label>
          <input type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />

          {error && <p className="error">{error}</p>}

          <button className="btn btn-block" style={{ marginTop: 18 }} disabled={busy}>
            {busy ? "Logging in…" : "Log in"}
          </button>
          <p className="muted" style={{ marginTop: 16, textAlign: "center" }}>
            New here? <Link to="/register">Create an account</Link>
          </p>
        </form>
      </section>
    </div>
  );
}