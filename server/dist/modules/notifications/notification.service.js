"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.markAllRead = exports.unreadCount = void 0;
exports.notify = notify;
exports.listNotifications = listNotifications;
exports.markRead = markRead;
const mongoose_1 = __importDefault(require("mongoose"));
const prisma_1 = require("../../lib/prisma");
const httpError_1 = require("../../utils/httpError");
const notification_model_1 = require("./notification.model");
const templates = {
    "task.assigned": (who, title) => `${who} assigned you to "${title}"`,
    "comment.created": (who, title) => `${who} commented on "${title}"`,
};
// Fire-and-forget, and never notify people about their own actions
function notify(n) {
    console.log("NOTIFY CALLED:", n);
    // Don't notify the actor about their own actions
    if (n.userId === n.actorId) {
        console.log("SELF-NOTIFICATION DETECTED. SKIPPING.");
        return;
    }
    (async () => {
        const actor = await prisma_1.prisma.user.findUnique({
            where: { id: n.actorId }, select: { name: true },
        });
        await notification_model_1.Notification.create({
            userId: n.userId,
            workspaceId: n.workspaceId,
            type: n.type,
            message: templates[n.type](actor?.name ?? "Someone", n.taskTitle),
            link: n.link,
        });
    })().catch((err) => console.error("notify failed:", err.message));
}
async function listNotifications(userId, unreadOnly, page, limit) {
    const filter = { userId, ...(unreadOnly && { readAt: { $exists: false } }) };
    const [items, total] = await Promise.all([
        notification_model_1.Notification.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
        notification_model_1.Notification.countDocuments(filter),
    ]);
    return { items, page, limit, total };
}
const unreadCount = (userId) => notification_model_1.Notification.countDocuments({ userId, readAt: { $exists: false } });
exports.unreadCount = unreadCount;
async function markRead(userId, id) {
    if (!mongoose_1.default.isValidObjectId(id))
        throw new httpError_1.HttpError(404, "Notification not found");
    // filtering by userId too means you can't touch other people's notifications
    const res = await notification_model_1.Notification.updateOne({ _id: id, userId }, { readAt: new Date() });
    if (res.matchedCount === 0)
        throw new httpError_1.HttpError(404, "Notification not found");
}
const markAllRead = (userId) => notification_model_1.Notification.updateMany({ userId, readAt: { $exists: false } }, { readAt: new Date() });
exports.markAllRead = markAllRead;
