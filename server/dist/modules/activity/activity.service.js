"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logActivity = logActivity;
exports.listActivity = listActivity;
const prisma_1 = require("../../lib/prisma");
const activity_model_1 = require("./activity.model");
// Fire-and-forget: a logging failure must never break the user's request
function logActivity(entry) {
    activity_model_1.Activity.create(entry).catch((err) => console.error("activity log failed:", err.message));
}
async function listActivity(workspaceId, page, limit) {
    const [items, total] = await Promise.all([
        activity_model_1.Activity.find({ workspaceId })
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean(),
        activity_model_1.Activity.countDocuments({ workspaceId }),
    ]);
    // Mongo has no joins, so fetch actor names from Postgres in ONE query
    const ids = [...new Set(items.map((i) => i.actorId))];
    const users = await prisma_1.prisma.user.findMany({
        where: { id: { in: ids } },
        select: { id: true, name: true },
    });
    const names = new Map(users.map((u) => [u.id, u.name]));
    return {
        items: items.map((i) => ({ ...i, actorName: names.get(i.actorId) ?? "Deleted user" })),
        page, limit, total,
    };
}
