import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, getErrorMessage } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import type { Workspace } from "../../lib/types";

// Card colors cycle through the palette so the grid feels lively
const CARD_BG = ["#a8bba0", "#ff6a2b", "#e3eadd", "#121412", "#ffd9c4"];
const darkCard = (bg: string) => bg === "#121412";

export default function WorkspacesPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [token, setToken] = useState("");

  const { data, isLoading, error } = useQuery({
    queryKey: ["workspaces"],
    queryFn: async () => (await api.get<Workspace[]>("/workspaces")).data,
  });

  const create = useMutation({
    mutationFn: async (n: string) => (await api.post<Workspace>("/workspaces", { name: n })).data,
    onSuccess: () => {
      setName("");
      void qc.invalidateQueries({ queryKey: ["workspaces"] });
    },
  });

  const accept = useMutation({
    mutationFn: async (t: string) => (await api.post("/invitations/accept", { token: t })).data,
    onSuccess: () => {
      setToken("");
      void qc.invalidateQueries({ queryKey: ["workspaces"] });
    },
  });

  const owned = data?.filter((w) => w.role === "OWNER").length ?? 0;
  const managed = data?.filter((w) => w.role === "ADMIN").length ?? 0;
  const firstName = user?.name.split(" ")[0] ?? "there";

  return (
    <>
      <h1 className="hello">Welcome back, {firstName}.</h1>
      <p className="muted" style={{ marginTop: 8, fontSize: "1rem" }}>
        Organize your work. Focus on what matters.
      </p>

      <div className="tiles">
        <div className="tile-card dark">
          <span>Workspaces</span>
          <strong>{data?.length ?? 0}</strong>
        </div>
        <div className="tile-card sage">
          <span>Owned by you</span>
          <strong>{owned}</strong>
        </div>
        <div className="tile-card plain">
          <span className="muted">Where you're an admin</span>
          <strong>{managed}</strong>
        </div>
      </div>

      <h2 className="section-title">Your workspaces</h2>
      {error && <p className="error">{getErrorMessage(error)}</p>}

      <div className="grid">
        {isLoading && [1, 2, 3].map((i) => <div key={i} className="skeleton" />)}
        {data?.map((w, i) => {
          const bg = CARD_BG[i % CARD_BG.length];
          return (
            <Link
              key={w.id}
              to={`/w/${w.id}`}
              className="ws-card"
              style={{ background: bg, color: darkCard(bg) ? "#f6f7f2" : "#121412" }}
            >
              <span className="ws-initial" style={darkCard(bg) ? { background: "#ff6a2b", color: "#121412" } : undefined}>
                {w.name[0]?.toUpperCase()}
              </span>
              <h3>{w.name}</h3>
              <span className="badge" style={{ background: "rgba(18,20,18,0.12)", color: "inherit" }}>{w.role}</span>
            </Link>
          );
        })}
      </div>
      {data?.length === 0 && <div className="empty">No workspaces yet. Create your first one below.</div>}

      <div className="two-col" style={{ marginTop: 28, gridTemplateColumns: "1fr 1fr" }}>
        <form
          className="card"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            create.mutate(name);
          }}
        >
          <h3>Create a workspace</h3>
          <label>Name</label>
          <input placeholder="e.g. Design team" value={name} onChange={(e) => setName(e.target.value)} required />
          {create.error && <p className="error">{getErrorMessage(create.error)}</p>}
          <button className="btn" style={{ marginTop: 14 }} disabled={create.isPending}>
            {create.isPending ? "Creating…" : "Create workspace"}
          </button>
        </form>

        <form
          className="card"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            accept.mutate(token);
          }}
        >
          <h3>Join with an invite</h3>
          <label>Invite token</label>
          <input placeholder="Paste token" value={token} onChange={(e) => setToken(e.target.value)} required />
          {accept.error && <p className="error">{getErrorMessage(accept.error)}</p>}
          <button className="btn btn-ghost" style={{ marginTop: 14 }} disabled={accept.isPending}>
            {accept.isPending ? "Joining…" : "Join workspace"}
          </button>
        </form>
      </div>
    </>
  );
}