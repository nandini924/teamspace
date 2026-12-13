import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { BellIcon } from "../../components/Icons";
import type { AppNotification, Paginated } from "../../lib/types";

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const qc = useQueryClient();

  // Close the dropdown when clicking anywhere outside it
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  // Polling every 30s for now. Socket.io will replace this with instant pushes.
  const unread = useQuery({
    queryKey: ["notifications", "unread"],
    queryFn: async () => (await api.get<{ count: number }>("/notifications/unread-count")).data.count,
    refetchInterval: 120_000,
  });

  const list = useQuery({
    queryKey: ["notifications", "list"],
    queryFn: async () => (await api.get<Paginated<AppNotification>>("/notifications", { params: { limit: 10 } })).data,
    enabled: open,
  });

  const invalidate = () => void qc.invalidateQueries({ queryKey: ["notifications"] });

  const markRead = useMutation({
    mutationFn: async (id: string) => api.patch(`/notifications/${id}/read`),
    onSuccess: invalidate,
  });
  const markAll = useMutation({
    mutationFn: async () => api.patch("/notifications/read-all"),
    onSuccess: invalidate,
  });

  function openNotification(n: AppNotification) {
    if (!n.readAt) markRead.mutate(n._id);
    setOpen(false);
    if (n.link.projectId) navigate(`/w/${n.workspaceId}/p/${n.link.projectId}`);
  }

  return (
    <div className="bell" ref={ref}>
      <button className="icon-btn" onClick={() => setOpen((o) => !o)} aria-label="Notifications">
        <BellIcon />
        {!!unread.data && <span className="dot">{unread.data > 9 ? "9+" : unread.data}</span>}
      </button>

      {open && (
        <div className="dropdown">
          <div className="dropdown-head">
            <strong>Notifications</strong>
            <button className="btn btn-ghost btn-sm" onClick={() => markAll.mutate()}>Mark all read</button>
          </div>
          {list.isLoading && <div className="skeleton" style={{ height: 60 }} />}
          {list.data?.items.length === 0 && <p className="muted" style={{ padding: 14 }}>You're all caught up.</p>}
          {list.data?.items.map((n) => (
            <div key={n._id} className={`notif ${n.readAt ? "" : "unread"}`} onClick={() => openNotification(n)}>
              <div>
                {n.message}
                <div className="muted">{new Date(n.createdAt).toLocaleString()}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}