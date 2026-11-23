import { Prisma, Role } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { HttpError } from "../../utils/httpError";
import { getProject } from "../projects/project.service";
import { CreateTaskInput, ListTasksQuery, UpdateTaskInput } from "./task.schema";

const assigneeSelect = { select: { id: true, name: true } };

// The assignee must belong to this task's workspace
async function assertAssignee(workspaceId: string, assigneeId?: string | null) {
  if (!assigneeId) return;
  const m = await prisma.membership.findUnique({
    where: { userId_workspaceId: { userId: assigneeId, workspaceId } },
  });
  if (!m) throw new HttpError(400, "Assignee is not a member of this workspace");
}

export async function listTasks(workspaceId: string, projectId: string, q: ListTasksQuery) {
  await getProject(workspaceId, projectId);

  const where: Prisma.TaskWhereInput = {
    projectId,
    ...(q.status && { status: q.status }),
    ...(q.priority && { priority: q.priority }),
    ...(q.assigneeId && { assigneeId: q.assigneeId }),
    ...(q.search && { title: { contains: q.search, mode: "insensitive" } }),
  };

  const [items, total] = await prisma.$transaction([
    prisma.task.findMany({
      where,
      orderBy: { [q.sort]: q.order } as Prisma.TaskOrderByWithRelationInput,
      skip: (q.page - 1) * q.limit,
      take: q.limit,
      include: { assignee: assigneeSelect },
    }),
    prisma.task.count({ where }),
  ]);

  return { items, page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) };
}

export async function createTask(
  workspaceId: string,
  projectId: string,
  userId: string,
  input: CreateTaskInput
) {
  await getProject(workspaceId, projectId);
  await assertAssignee(workspaceId, input.assigneeId);
  return prisma.task.create({
    data: { ...input, projectId, createdById: userId },
    include: { assignee: assigneeSelect },
  });
}

export async function getTask(workspaceId: string, projectId: string, taskId: string) {
  const task = await prisma.task.findFirst({
    where: { id: taskId, projectId, project: { workspaceId } },
    include: { assignee: assigneeSelect },
  });
  if (!task) throw new HttpError(404, "Task not found");
  return task;
}

export async function updateTask(
  workspaceId: string,
  projectId: string,
  taskId: string,
  input: UpdateTaskInput
) {
  await getTask(workspaceId, projectId, taskId);
  await assertAssignee(workspaceId, input.assigneeId);
  return prisma.task.update({
    where: { id: taskId },
    data: input,
    include: { assignee: assigneeSelect },
  });
}

export async function deleteTask(
  workspaceId: string,
  projectId: string,
  taskId: string,
  actor: { id: string; role: Role }
) {
  const task = await getTask(workspaceId, projectId, taskId);
  if (actor.role === "MEMBER" && task.createdById !== actor.id) {
    throw new HttpError(403, "Members can only delete tasks they created");
  }
  await prisma.task.delete({ where: { id: taskId } });
}