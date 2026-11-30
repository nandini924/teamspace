"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listTasks = listTasks;
exports.createTask = createTask;
exports.getTask = getTask;
exports.updateTask = updateTask;
exports.deleteTask = deleteTask;
const prisma_1 = require("../../lib/prisma");
const httpError_1 = require("../../utils/httpError");
const project_service_1 = require("../projects/project.service");
const activity_service_1 = require("../activity/activity.service");
const notification_service_1 = require("../notifications/notification.service");
const assigneeSelect = { select: { id: true, name: true } };
// The assignee must belong to this task's workspace
async function assertAssignee(workspaceId, assigneeId) {
    if (!assigneeId)
        return;
    const m = await prisma_1.prisma.membership.findUnique({
        where: { userId_workspaceId: { userId: assigneeId, workspaceId } },
    });
    if (!m)
        throw new httpError_1.HttpError(400, "Assignee is not a member of this workspace");
}
async function listTasks(workspaceId, projectId, q) {
    await (0, project_service_1.getProject)(workspaceId, projectId);
    const where = {
        projectId,
        ...(q.status && { status: q.status }),
        ...(q.priority && { priority: q.priority }),
        ...(q.assigneeId && { assigneeId: q.assigneeId }),
        ...(q.search && { title: { contains: q.search, mode: "insensitive" } }),
    };
    const [items, total] = await prisma_1.prisma.$transaction([
        prisma_1.prisma.task.findMany({
            where,
            orderBy: { [q.sort]: q.order },
            skip: (q.page - 1) * q.limit,
            take: q.limit,
            include: { assignee: assigneeSelect },
        }),
        prisma_1.prisma.task.count({ where }),
    ]);
    return { items, page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) };
}
async function createTask(workspaceId, projectId, userId, input) {
    await (0, project_service_1.getProject)(workspaceId, projectId);
    await assertAssignee(workspaceId, input.assigneeId);
    const task = await prisma_1.prisma.task.create({
        data: { ...input, projectId, createdById: userId },
        include: { assignee: assigneeSelect },
    });
    (0, activity_service_1.logActivity)({
        workspaceId, projectId, actorId: userId, type: "task.created",
        entityId: task.id, meta: { title: task.title },
    });
    if (task.assigneeId) {
        (0, notification_service_1.notify)({
            userId: task.assigneeId, actorId: userId, workspaceId, type: "task.assigned",
            taskTitle: task.title, link: { projectId, taskId: task.id },
        });
    }
    else {
        console.log("NO ASSIGNEE FOUND. NOTIFICATION SKIPPED.");
    }
    return task;
}
async function getTask(workspaceId, projectId, taskId) {
    const task = await prisma_1.prisma.task.findFirst({
        where: { id: taskId, projectId, project: { workspaceId } },
        include: { assignee: assigneeSelect },
    });
    if (!task)
        throw new httpError_1.HttpError(404, "Task not found");
    return task;
}
async function updateTask(workspaceId, projectId, taskId, actorId, input) {
    const before = await getTask(workspaceId, projectId, taskId);
    await assertAssignee(workspaceId, input.assigneeId);
    const task = await prisma_1.prisma.task.update({
        where: { id: taskId },
        data: input,
        include: { assignee: assigneeSelect },
    });
    const base = { workspaceId, projectId, actorId, entityId: taskId };
    if (input.status && input.status !== before.status) {
        (0, activity_service_1.logActivity)({
            ...base, type: "task.status_changed",
            meta: { title: task.title, from: before.status, to: input.status },
        });
    }
    if (input.assigneeId !== undefined && input.assigneeId !== before.assigneeId) {
        (0, activity_service_1.logActivity)({
            ...base, type: "task.assigned",
            meta: { title: task.title, assigneeId: input.assigneeId },
        });
        if (input.assigneeId) {
            (0, notification_service_1.notify)({
                userId: input.assigneeId, actorId, workspaceId, type: "task.assigned",
                taskTitle: task.title, link: { projectId, taskId },
            });
        }
    }
    return task;
}
async function deleteTask(workspaceId, projectId, taskId, actor) {
    const task = await getTask(workspaceId, projectId, taskId);
    if (actor.role === "MEMBER" && task.createdById !== actor.id) {
        throw new httpError_1.HttpError(403, "Members can only delete tasks they created");
    }
    await prisma_1.prisma.task.delete({ where: { id: taskId } });
    (0, activity_service_1.logActivity)({
        workspaceId, projectId, actorId: actor.id, type: "task.deleted",
        entityId: taskId, meta: { title: task.title },
    });
}
