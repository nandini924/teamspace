import { useState, type DragEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, getErrorMessage } from "../../lib/api";
import Avatar from "../../components/Avatar";
import { ArrowLeftIcon, CalendarIcon, PlusIcon } from "../../components/Icons";
import type { Paginated, Task, TaskStatus } from "../../lib/types";
import TaskModal from "./TaskModal";
import { useProjectRoom } from "../../lib/useRealtime";

const COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: "TODO", label: "To do" },
  { status: "IN_PROGRESS", label: "In progress" },
  { status: "DONE", label: "Done" },
];

export default function ProjectBoardPage() {
  const { workspaceId = "", projectId = "" } = useParams();
  useProjectRoom(workspaceId, projectId);
  const qc = useQueryClient();
  const [selected, setSelected] = useState<Task | "new" | null>(null);
  const [overColumn, setOverColumn] = useState<TaskStatus | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const queryKey = ["tasks", projectId];
  const taskUrl = `/workspaces/${workspaceId}/projects/${projectId}/tasks`;

  const { data, isLoading, error } = useQuery({
    queryKey,
    queryFn: async () =>
      (await api.get<Paginated<Task>>(taskUrl, { params: { limit: 100, sort: "createdAt", order: "asc" } })).data,
  });

  // Optimistic update: change the UI first, roll back if the server says no
  const move = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: TaskStatus }) =>
      (await api.patch<Task>(`${taskUrl}/${id}`, { status })).data,
    onMutate: async ({ id, status }) => {
      await qc.cancelQueries({ queryKey });
      const previous = qc.getQueryData<Paginated<Task>>(queryKey);
      qc.setQueryData<Paginated<Task>>(queryKey, (old) =>
        old ? { ...old, items: old.items.map((t) => (t.id === id ? { ...t, status } : t)) } : old
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(queryKey, ctx.previous);
    },
    onSettled: () => void qc.invalidateQueries({ queryKey }),
  });

  function onDrop(e: DragEvent, status: TaskStatus) {
    e.preventDefault();
    setOverColumn(null);
    setDraggingId(null);
    const id = e.dataTransfer.getData("text/plain");
    const task = data?.items.find((t) => t.id === id);
    if (task && task.status !== status) move.mutate({ id, status });
  }

  const isOverdue = (t: Task) => !!t.dueDate && t.status !== "DONE" && new Date(t.dueDate) < new Date();

  return (
    <>
      <Link to={`/w/${workspaceId}`} className="back"><ArrowLeftIcon width={15} height={15} /> Back to workspace</Link>

      <div className="page-head row between">
        <div>
          <h1>Board</h1>
          <p className="muted">Drag cards between columns. Click a card to edit it.</p>
        </div>
        <button className="btn" onClick={() => setSelected("new")}><PlusIcon width={16} height={16} /> New task</button>
      </div>

      {error && <p className="error">{getErrorMessage(error)}</p>}
      {move.error && <p className="error">Move failed: {getErrorMessage(move.error)}</p>}

      <div className="board">
        {COLUMNS.map((col) => {
          const tasks = data?.items.filter((t) => t.status === col.status) ?? [];
          return (
            <div
              key={col.status}
              className={`column col-${col.status} ${overColumn === col.status ? "over" : ""}`}
              onDragOver={(e) => {
                e.preventDefault(); // required, or the drop is rejected
                setOverColumn(col.status);
              }}
              onDragLeave={() => setOverColumn(null)}
              onDrop={(e) => onDrop(e, col.status)}
            >
              <div className="column-head">{col.label}<span className="count">{tasks.length}</span></div>

              {isLoading && <div className="skeleton" style={{ height: 70 }} />}
              {!isLoading && tasks.length === 0 && <p className="drop-hint">Drop tasks here</p>}

              {tasks.map((t) => (
                <div
                  key={t.id}
                  className={`task ${draggingId === t.id ? "dragging" : ""}`}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", t.id);
                    setDraggingId(t.id);
                  }}
                  onDragEnd={() => setDraggingId(null)}
                  onClick={() => setSelected(t)}
                >
                  <div className="task-title">{t.title}</div>
                  <div className="task-meta">
                    <span className={`badge prio-${t.priority}`}>{t.priority}</span>
                    {t.dueDate && (
                      <span className={`row due ${isOverdue(t) ? "overdue" : ""}`} style={{ gap: 4 }}>
                        <CalendarIcon /> {new Date(t.dueDate).toLocaleDateString()}
                      </span>
                    )}
                    {t.assignee && <Avatar name={t.assignee.name} size={24} />}
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {selected && (
        <TaskModal
          workspaceId={workspaceId}
          projectId={projectId}
          task={selected === "new" ? null : selected}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}