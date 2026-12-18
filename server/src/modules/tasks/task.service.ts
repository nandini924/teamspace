import { Prisma, Role } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { HttpError } from "../../utils/httpError";
import { getProject } from "../projects/project.service";
import { CreateTaskInput, ListTasksQuery, UpdateTaskInput } from "./task.schema";
import { logActivity } from "../activity/activity.service";
import { notify } from "../notifications/notification.service";
import { bumpTasksVersion, cached, getTasksVersion } from "../../utils/cache";
import { emitToProject } from "../../sockets";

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
  await getProject(workspaceId, projectId); // authorization BEFORE the cache, always

  const version = await getTasksVersion(projectId);
  const key = `tasks:${projectId}:v${version}:${JSON.stringify(q)}`;

  return cached(key, 60, async () => {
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
  });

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
  const task = await prisma.task.create({
    data: { ...input, projectId, createdById: userId },
    include: { assignee: assigneeSelect },
  });
  await bumpTasksVersion(projectId);
  emitToProject(projectId, "task:changed", { workspaceId, projectId, taskId: task.id });
  logActivity({
    workspaceId, projectId, actorId: userId, type: "task.created",
    entityId: task.id, meta: { title: task.title },
  });
  if (task.assigneeId) {
    notify({
      userId: task.assigneeId, actorId: userId, workspaceId, type: "task.assigned",
      taskTitle: task.title, link: { projectId, taskId: task.id },
    });
  

} else {
  console.log("NO ASSIGNEE FOUND. NOTIFICATION SKIPPED.");
}
  return task;
}
// Goes through createTask, so permissions, activity, cache and sockets all behave as usual
export async function createTasksBulk(
  workspaceId: string,
  projectId: string,
  userId: string,
  inputs: CreateTaskInput[]
) {
  const created = [];
  for (const input of inputs) {
    created.push(await createTask(workspaceId, projectId, userId, input));
  }
  return created;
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
  actorId: string,
  input: UpdateTaskInput
) {
  const before = await getTask(workspaceId, projectId, taskId);
  await assertAssignee(workspaceId, input.assigneeId);
  const task = await prisma.task.update({
    where: { id: taskId },
    data: input,
    include: { assignee: assigneeSelect },
  });

  await bumpTasksVersion(projectId); 
  emitToProject(projectId, "task:changed", { workspaceId, projectId, taskId });  

  const base = { workspaceId, projectId, actorId, entityId: taskId };
  if (input.status && input.status !== before.status) {
    logActivity({
      ...base, type: "task.status_changed",
      meta: { title: task.title, from: before.status, to: input.status },
    });
  }
  if (input.assigneeId !== undefined && input.assigneeId !== before.assigneeId) {
    logActivity({
      ...base, type: "task.assigned",
      meta: { title: task.title, assigneeId: input.assigneeId },
    });
    if (input.assigneeId) {
      notify({
        userId: input.assigneeId, actorId, workspaceId, type: "task.assigned",
        taskTitle: task.title, link: { projectId, taskId },
      });
    }
  }
  return task;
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
  await bumpTasksVersion(projectId); 
  emitToProject(projectId, "task:changed", { workspaceId, projectId, taskId });
  logActivity({
    workspaceId, projectId, actorId: actor.id, type: "task.deleted",
    entityId: taskId, meta: { title: task.title },
  });
}