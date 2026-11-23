import type { Role } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { HttpError } from "../../utils/httpError";
import { getTask } from "../tasks/task.service";
// Phase C: import { logActivity } from "../activity/activity.service";
// Phase C: import { notify } from "../notifications/notification.service";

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
  return prisma.comment.update({
    where: { id: commentId }, data: { body }, include: { author: authorSelect },
  });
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
}