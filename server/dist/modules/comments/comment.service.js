"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listComments = listComments;
exports.createComment = createComment;
exports.updateComment = updateComment;
exports.deleteComment = deleteComment;
const prisma_1 = require("../../lib/prisma");
const httpError_1 = require("../../utils/httpError");
const task_service_1 = require("../tasks/task.service");
const activity_service_1 = require("../activity/activity.service");
const notification_service_1 = require("../notifications/notification.service");
const authorSelect = { select: { id: true, name: true } };
async function listComments(workspaceId, projectId, taskId, page, limit) {
    await (0, task_service_1.getTask)(workspaceId, projectId, taskId); // scope check first
    const [items, total] = await prisma_1.prisma.$transaction([
        prisma_1.prisma.comment.findMany({
            where: { taskId },
            orderBy: { createdAt: "asc" },
            skip: (page - 1) * limit,
            take: limit,
            include: { author: authorSelect },
        }),
        prisma_1.prisma.comment.count({ where: { taskId } }),
    ]);
    return { items, page, limit, total, totalPages: Math.ceil(total / limit) };
}
async function createComment(workspaceId, projectId, taskId, userId, body) {
    const task = await (0, task_service_1.getTask)(workspaceId, projectId, taskId);
    const comment = await prisma_1.prisma.comment.create({
        data: { body, taskId, authorId: userId },
        include: { author: authorSelect },
    });
    // Phase C: log activity + notify task.assigneeId and task.createdById here
    (0, activity_service_1.logActivity)({
        workspaceId, projectId, actorId: userId, type: "comment.created",
        entityId: taskId, meta: { title: task.title, commentId: comment.id },
    });
    const recipients = new Set([task.assigneeId, task.createdById].filter(Boolean));
    for (const r of recipients) {
        (0, notification_service_1.notify)({
            userId: r, actorId: userId, workspaceId, type: "comment.created",
            taskTitle: task.title, link: { projectId, taskId },
        });
    }
    return comment;
}
async function getComment(taskId, commentId) {
    const c = await prisma_1.prisma.comment.findFirst({ where: { id: commentId, taskId } });
    if (!c)
        throw new httpError_1.HttpError(404, "Comment not found");
    return c;
}
async function updateComment(workspaceId, projectId, taskId, commentId, userId, body) {
    await (0, task_service_1.getTask)(workspaceId, projectId, taskId);
    const c = await getComment(taskId, commentId);
    if (c.authorId !== userId)
        throw new httpError_1.HttpError(403, "You can only edit your own comments");
    return prisma_1.prisma.comment.update({
        where: { id: commentId }, data: { body }, include: { author: authorSelect },
    });
}
async function deleteComment(workspaceId, projectId, taskId, commentId, actor) {
    await (0, task_service_1.getTask)(workspaceId, projectId, taskId);
    const c = await getComment(taskId, commentId);
    const isAuthor = c.authorId === actor.id;
    if (!isAuthor && actor.role === "MEMBER") {
        throw new httpError_1.HttpError(403, "Only the author or an admin can delete this comment");
    }
    await prisma_1.prisma.comment.delete({ where: { id: commentId } });
}
