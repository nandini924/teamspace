import type { Role } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { HttpError } from "../../utils/httpError";
import { getTask } from "../tasks/task.service"; 
import { logActivity } from "../activity/activity.service";
 import { notify } from "../notifications/notification.service";
 import { emitToProject } from "../../sockets";

const authorSelect = { select: { id: true, name: true } };

export async function listComments(
  workspaceId: string, projectId: string, taskId: string, page: number, limit: number
) {
  await getTask(workspaceId, projectId, taskId); // scope check first
  const [items, total] = await prisma.$transaction([
    prisma.comment.findMany({
      where: { taskId },
      orderBy: { createdAt: "asc" },
      skip: (page - 1) * limit,
      take: limit,
      include: { author: authorSelect },
    }),
    prisma.comment.count({ where: { taskId } }),
  ]);
  return { items, page, limit, total, totalPages: Math.ceil(total / limit) };
}

export async function createComment(
  workspaceId: string, projectId: string, taskId: string, userId: string, body: string
) {
  const task = await getTask(workspaceId, projectId, taskId);
  const comment = await prisma.comment.create({
    data: { body, taskId, authorId: userId },
    include: { author: authorSelect },
  });
  // Phase C: log activity + notify task.assigneeId and task.createdById here

logActivity({
  workspaceId, projectId, actorId: userId, type: "comment.created",
  entityId: taskId, meta: { title: task.title, commentId: comment.id },
});
const recipients = new Set([task.assigneeId, task.createdById].filter(Boolean) as string[]);
for (const r of recipients) {
  notify({
    userId: r, actorId: userId, workspaceId, type: "comment.created",
    taskTitle: task.title, link: { projectId, taskId },
  });
}

 emitToProject(projectId, "comment:changed", { workspaceId, projectId, taskId });
  return comment;
}

async function getComment(taskId: string, commentId: string) {
  const c = await prisma.comment.findFirst({ where: { id: commentId, taskId } });
  if (!c) throw new HttpError(404, "Comment not found");
  return c;
}

export async function updateComment(
  workspaceId: string, projectId: string, taskId: string,
  commentId: string, userId: string, body: string
) {
  await getTask(workspaceId, projectId, taskId);
  const c = await getComment(taskId, commentId);
  if (c.authorId !== userId) throw new HttpError(403, "You can only edit your own comments");
  const updated = await prisma.comment.update({
    where: { id: commentId }, data: { body }, include: { author: authorSelect },
  });
  emitToProject(projectId, "comment:changed", { workspaceId, projectId, taskId });
  return updated;
}

export async function deleteComment(
  workspaceId: string, projectId: string, taskId: string,
  commentId: string, actor: { id: string; role: Role }
) {
  await getTask(workspaceId, projectId, taskId);
  const c = await getComment(taskId, commentId);
  const isAuthor = c.authorId === actor.id;
  if (!isAuthor && actor.role === "MEMBER") {
    throw new HttpError(403, "Only the author or an admin can delete this comment");
  }
  await prisma.comment.delete({ where: { id: commentId } });
  emitToProject(projectId, "comment:changed", { workspaceId, projectId, taskId });
}