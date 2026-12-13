import { Link, NavLink, Outlet } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import type { Workspace } from "../lib/types";
import Avatar, { colorFor } from "./Avatar";
import NotificationBell from "../features/notifications/NotificationBell";
import { useUserRealtime } from "../lib/useRealtime";

export default function Layout() {
  useUserRealtime();
  const { user, logout } = useAuth();

  const workspaces = useQuery({
    queryKey: ["workspaces"],
    queryFn: async () => (await api.get<Workspace[]>("/workspaces")).data,
  });

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link to="/" className="brand">
          <span className="brand-logo">T</span> TeamSpace
        </Link>

        <nav>
          <div className="side-label">MENU</div>
          <NavLink to="/" end className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}>
            Dashboard
          </NavLink>
        </nav>

        <nav>
          <div className="side-label">WORKSPACES</div>
          {workspaces.data?.map((w) => (
            <NavLink
              key={w.id}
              to={`/w/${w.id}`}
              className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}
            >
              <span className="side-dot" style={{ background: colorFor(w.name) }}>
                {w.name[0]?.toUpperCase()}
              </span>
              {w.name}
            </NavLink>
          ))}
          {workspaces.data?.length === 0 && <p className="muted" style={{ padding: "0 12px" }}>No workspaces yet</p>}
        </nav>

        <div className="side-foot">
          <button className="side-link" style={{ width: "100%", background: "none", border: 0, cursor: "pointer" }} onClick={() => void logout()}>
            Log out
          </button>
        </div>
      </aside>

      <div className="main-panel">
        <div className="main-top">
          <NotificationBell />
          <div className="user-chip">
            <Avatar name={user?.name ?? "?"} size={36} />
            <span>{user?.name}</span>
          </div>
        </div>
        <Outlet />
      </div>
    </div>
  );
}