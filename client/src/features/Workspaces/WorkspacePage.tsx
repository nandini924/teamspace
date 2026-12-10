import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, getErrorMessage } from "../../lib/api";
import Avatar, { colorFor } from "../../components/Avatar";
import { ArrowLeftIcon } from "../../components/Icons";
import type { ActivityItem, Member, Paginated, Project, Workspace } from "../../lib/types";

function describe(a: ActivityItem): string {
  const title = String(a.meta.title ?? "a task");
  switch (a.type) {
    case "task.created": return `${a.actorName} created "${title}"`;
    case "task.status_changed": return `${a.actorName} moved "${title}" from ${String(a.meta.from)} to ${String(a.meta.to)}`;
    case "task.assigned": return `${a.actorName} changed the assignee of "${title}"`;
    case "task.deleted": return `${a.actorName} deleted "${title}"`;
    case "comment.created": return `${a.actorName} commented on "${title}"`;
    default: return `${a.actorName}: ${a.type}`;
  }
}

export default function WorkspacePage() {
  const { workspaceId = "" } = useParams();
  const qc = useQueryClient();
  const [projectName, setProjectName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"MEMBER" | "ADMIN">("MEMBER");
  const [inviteToken, setInviteToken] = useState("");

  const base = `/workspaces/${workspaceId}`;

  const workspace = useQuery({
    queryKey: ["workspace", workspaceId],
    queryFn: async () => (await api.get<Workspace>(base)).data,
  });
  const projects = useQuery({
    queryKey: ["projects", workspaceId],
    queryFn: async () => (await api.get<Project[]>(`${base}/projects`)).data,
  });
  const members = useQuery({
    queryKey: ["members", workspaceId],
    queryFn: async () => (await api.get<Member[]>(`${base}/members`)).data,
  });
  const activity = useQuery({
    queryKey: ["activity", workspaceId],
    queryFn: async () => (await api.get<Paginated<ActivityItem>>(`${base}/activity`, { params: { limit: 12 } })).data,
  });

  const createProject = useMutation({
    mutationFn: async (name: string) => (await api.post<Project>(`${base}/projects`, { name })).data,
    onSuccess: () => {
      setProjectName("");
      void qc.invalidateQueries({ queryKey: ["projects", workspaceId] });
    },
  });

  const invite = useMutation({
    mutationFn: async () =>
      (await api.post<{ token: string }>(`${base}/invitations`, { email: inviteEmail, role: inviteRole })).data,
    onSuccess: (d) => {
      setInviteToken(d.token);
      setInviteEmail("");
    },
  });

  if (workspace.isLoading) return <div className="skeleton" />;
  if (workspace.error) return <p className="error">{getErrorMessage(workspace.error)}</p>;

  const role = workspace.data?.role;
  const canInvite = role !== "MEMBER";
  const totalTasks = projects.data?.reduce((sum, p) => sum + (p._count?.tasks ?? 0), 0) ?? 0;

  return (
    <>
      <Link to="/" className="back"><ArrowLeftIcon width={15} height={15} /> All workspaces</Link>

      <div className="page-head row">
        <div className="tile" style={{ background: colorFor(workspace.data?.name ?? ""), marginBottom: 0 }}>
          {workspace.data?.name[0]?.toUpperCase()}
        </div>
        <div>
          <h1>{workspace.data?.name}</h1>
          <span className={`badge role-${role}`}>{role}</span>
        </div>
      </div>

      <div className="stats">
        <div className="card stat"><span className="muted">Projects</span><strong>{projects.data?.length ?? 0}</strong></div>
        <div className="card stat"><span className="muted">Tasks</span><strong>{totalTasks}</strong></div>
        <div className="card stat"><span className="muted">Members</span><strong>{members.data?.length ?? 0}</strong></div>
      </div>

      <div className="two-col">
        <section>
          <h3 className="section-title">Projects</h3>
          <div className="grid">
            {projects.isLoading && [1, 2].map((i) => <div key={i} className="skeleton" />)}
            {projects.data?.map((p) => (
              <Link key={p.id} to={`/w/${workspaceId}/p/${p.id}`} className="card card-link">
                <strong>{p.name}</strong>
                <p className="muted" style={{ marginTop: 6 }}>{p._count?.tasks ?? 0} tasks</p>
              </Link>
            ))}
          </div>
          {projects.data?.length === 0 && <div className="empty">No projects yet. Add your first one below.</div>}

          <form
            className="card row"
            style={{ marginTop: 14 }}
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              createProject.mutate(projectName);
            }}
          >
            <input placeholder="New project name" value={projectName} onChange={(e) => setProjectName(e.target.value)} required />
            <button className="btn" style={{ whiteSpace: "nowrap" }} disabled={createProject.isPending}>Add project</button>
          </form>
          {createProject.error && <p className="error">{getErrorMessage(createProject.error)}</p>}

          <h3 className="section-title">Recent activity</h3>
          <div className="card">
            {activity.data?.items.length === 0 && <p className="muted">Nothing has happened yet.</p>}
            <ul className="timeline">
              {activity.data?.items.map((a) => (
                <li key={a._id}>
                  {describe(a)}
                  <div className="muted">{new Date(a.createdAt).toLocaleString()}</div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <aside>
          <h3 className="section-title">Members</h3>
          <div className="card">
            {members.data?.map((m) => (
              <div key={m.user.id} className="member">
                <Avatar name={m.user.name} size={34} />
                <div className="member-info">
                  <strong>{m.user.name}</strong>
                  <span className="muted">{m.user.email}</span>
                </div>
                <span className={`badge role-${m.role}`}>{m.role}</span>
              </div>
            ))}
          </div>

          {canInvite && (
            <form
              className="card"
              style={{ marginTop: 14 }}
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                invite.mutate();
              }}
            >
              <h3>Invite someone</h3>
              <label>Email</label>
              <input type="email" placeholder="teammate@company.com" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} required />
              <label>Role</label>
              <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value as "MEMBER" | "ADMIN")}>
                <option value="MEMBER">Member</option>
                {role === "OWNER" && <option value="ADMIN">Admin</option>}
              </select>
              {invite.error && <p className="error">{getErrorMessage(invite.error)}</p>}
              <button className="btn btn-block" style={{ marginTop: 14 }} disabled={invite.isPending}>
                {invite.isPending ? "Creating…" : "Create invite"}
              </button>
              {inviteToken && (
                <div className="notice">
                  Send this token to them. They paste it under "Join with an invite":
                  <br /><strong>{inviteToken}</strong>
                </div>
              )}
            </form>
          )}
        </aside>
      </div>
    </>
  );
}