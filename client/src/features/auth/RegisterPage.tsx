import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/auth";
import { getErrorMessage } from "../../lib/api";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register(name, email, password);
      navigate("/", { replace: true });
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
        <h1>Start your first workspace in a minute.</h1>
        <p>Create an account, invite your team and give every task a home.</p>
        <ul>
          <li>Free to try, no setup</li>
          <li>Secure sign-in with rotating sessions</li>
          <li>Built for small teams that move fast</li>
        </ul>
      </section>

      <section className="auth-panel">
        <form className="auth-card" onSubmit={onSubmit}>
          <h2>Create your account</h2>
          <p className="muted">It only takes a few seconds.</p>

          <label>Name</label>
          <input placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} required />
          <label>Email</label>
          <input type="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <label>Password</label>
          <input type="password" minLength={8} placeholder="At least 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} required />

          {error && <p className="error">{error}</p>}

          <button className="btn btn-block" style={{ marginTop: 18 }} disabled={busy}>
            {busy ? "Creating…" : "Create account"}
          </button>
          <p className="muted" style={{ marginTop: 16, textAlign: "center" }}>
            Already have an account? <Link to="/login">Log in</Link>
          </p>
        </form>
      </section>
    </div>
  );
}