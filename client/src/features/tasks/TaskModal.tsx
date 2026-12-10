import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, getErrorMessage } from "../../lib/api";
import Avatar from "../../components/Avatar";
import { CloseIcon } from "../../components/Icons";
import type { Comment, Member, Paginated, Priority, Task, TaskStatus } from "../../lib/types";

interface Props {
  workspaceId: string;
  projectId: string;
  task: Task | null; // null = creating a new task
  onClose: () => void;
}

export default function TaskModal({ workspaceId, projectId, task, onClose }: Props) {
  const qc = useQueryClient();
  const taskUrl = `/workspaces/${workspaceId}/projects/${projectId}/tasks`;

  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? "TODO");
  const [priority, setPriority] = useState<Priority>(task?.priority ?? "MEDIUM");
  const [assigneeId, setAssigneeId] = useState(task?.assigneeId ?? "");
  const [dueDate, setDueDate] = useState(task?.dueDate?.slice(0, 10) ?? "");

  const members = useQuery({
    queryKey: ["members", workspaceId],
    queryFn: async () => (await api.get<Member[]>(`/workspaces/${workspaceId}/members`)).data,
  });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["tasks", projectId] });
    void qc.invalidateQueries({ queryKey: ["activity", workspaceId] });
  };

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        title,
        description: description || null,
        status,
        priority,
        assigneeId: assigneeId || null,
        dueDate: dueDate ? new Date(dueDate).toISOString() : null,
      };
      return task ? api.patch(`${taskUrl}/${task.id}`, payload) : api.post(taskUrl, payload);
    },
    onSuccess: () => {
      refresh();
      onClose();
    },
  });

  const remove = useMutation({
    mutationFn: async () => api.delete(`${taskUrl}/${task!.id}`),
    onSuccess: () => {
      refresh();
      onClose();
    },
  });

  const error = save.error ?? remove.error;

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{task ? "Edit task" : "New task"}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><CloseIcon /></button>
        </div>

        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <label>Title</label>
          <input autoFocus placeholder="What needs to be done?" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} />
          <label>Description</label>
          <textarea rows={3} placeholder="Add more detail…" value={description} onChange={(e) => setDescription(e.target.value)} />

          <div className="fields">
            <div>
              <label>Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>
                <option value="TODO">To do</option>
                <option value="IN_PROGRESS">In progress</option>
                <option value="DONE">Done</option>
              </select>
            </div>
            <div>
              <label>Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </div>
            <div>
              <label>Assignee</label>
              <select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
                <option value="">Unassigned</option>
                {members.data?.map((m) => (
                  <option key={m.user.id} value={m.user.id}>{m.user.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label>Due date</label>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
          </div>

          {error && <p className="error">{getErrorMessage(error)}</p>}

          <div className="modal-foot">
            <div className="row">
              <button className="btn" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save task"}</button>
              <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            </div>
            {task && (
              <button
                type="button"
                className="btn btn-danger btn-sm"
                disabled={remove.isPending}
                onClick={() => window.confirm("Delete this task?") && remove.mutate()}
              >
                Delete
              </button>
            )}
          </div>
        </form>

        {task && <Comments workspaceId={workspaceId} projectId={projectId} taskId={task.id} />}
      </div>
    </div>
  );
}

function Comments({ workspaceId, projectId, taskId }: { workspaceId: string; projectId: string; taskId: string }) {
  const qc = useQueryClient();
  const [body, setBody] = useState("");
  const url = `/workspaces/${workspaceId}/projects/${projectId}/tasks/${taskId}/comments`;

  const comments = useQuery({
    queryKey: ["comments", taskId],
    queryFn: async () => (await api.get<Paginated<Comment>>(url, { params: { limit: 100 } })).data,
  });

  const add = useMutation({
    mutationFn: async () => (await api.post<Comment>(url, { body })).data,
    onSuccess: () => {
      setBody("");
      void qc.invalidateQueries({ queryKey: ["comments", taskId] });
      void qc.invalidateQueries({ queryKey: ["activity", workspaceId] });
    },
  });

  return (
    <div className="comments">
      <h3 style={{ marginBottom: 12 }}>Comments</h3>
      {comments.data?.items.length === 0 && <p className="muted" style={{ marginBottom: 12 }}>No comments yet. Start the conversation.</p>}
      {comments.data?.items.map((c) => (
        <div key={c.id} className="comment">
          <Avatar name={c.author?.name ?? "Deleted user"} size={30} />
          <div className="bubble">
            <strong>{c.author?.name ?? "Deleted user"}</strong>
            <span className="muted">{new Date(c.createdAt).toLocaleString()}</span>
            <div style={{ marginTop: 2 }}>{c.body}</div>
          </div>
        </div>
      ))}
      <form
        className="row"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          if (body.trim()) add.mutate();
        }}
      >
        <input placeholder="Write a comment…" value={body} onChange={(e) => setBody(e.target.value)} />
        <button className="btn" disabled={add.isPending}>Send</button>
      </form>
      {add.error && <p className="error">{getErrorMessage(add.error)}</p>}
    </div>
  );
}