export type Role = "OWNER" | "ADMIN" | "MEMBER";
export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE";
export type Priority = "LOW" | "MEDIUM" | "HIGH";

export interface User { id: string; name: string; email: string; createdAt: string }
export interface Workspace { id: string; name: string; createdAt: string; role: Role }
export interface Project { id: string; name: string; workspaceId: string; createdAt: string; _count?: { tasks: number } }
export interface Member { role: Role; createdAt: string; user: { id: string; name: string; email: string } }

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: Priority;
  dueDate: string | null;
  projectId: string;
  assigneeId: string | null;
  createdById: string | null;
  assignee: { id: string; name: string } | null;
  createdAt: string;
}

export interface Comment {
  id: string;
  body: string;
  taskId: string;
  author: { id: string; name: string } | null;
  createdAt: string;
}

export interface Paginated<T> { items: T[]; page: number; limit: number; total: number }

export interface AppNotification {
  _id: string;
  workspaceId: string;
  type: string;
  message: string;
  link: { projectId?: string; taskId?: string };
  readAt?: string;
  createdAt: string;
}

export interface ActivityItem {
  _id: string;
  type: string;
  actorName: string;
  meta: Record<string, unknown>;
  createdAt: string;
}