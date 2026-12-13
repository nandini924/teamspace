import mongoose from "mongoose";
import { prisma } from "../../lib/prisma";
import { HttpError } from "../../utils/httpError";
import { Notification } from "./notification.model";
import { emitToUser } from "../../sockets";


const templates = {
  "task.assigned": (who: string, title: string) => `${who} assigned you to "${title}"`,
  "comment.created": (who: string, title: string) => `${who} commented on "${title}"`,
} as const;

type NotifyInput = {
  userId: string;       // who receives it
  actorId: string;      // who caused it
  workspaceId: string;
  type: keyof typeof templates;
  taskTitle: string;
  link: { projectId: string; taskId: string };
};

// Fire-and-forget, and never notify people about their own actions
export function notify(n: NotifyInput) {
  console.log("NOTIFY CALLED:", n);
  // Don't notify the actor about their own actions
  if (n.userId === n.actorId) {
    console.log("SELF-NOTIFICATION DETECTED. SKIPPING.");
    return;
  }
  (async () => {
    const actor = await prisma.user.findUnique({
      where: { id: n.actorId }, select: { name: true },
    });
    await Notification.create({
      userId: n.userId,
      workspaceId: n.workspaceId,
      type: n.type,
      message: templates[n.type](actor?.name ?? "Someone", n.taskTitle),
      link: n.link,
    });
    emitToUser(n.userId, "notification:changed", {});
  })().catch((err) => console.error("notify failed:", err.message));
}

export async function listNotifications(userId: string, unreadOnly: boolean, page: number, limit: number) {
  const filter = { userId, ...(unreadOnly && { readAt: { $exists: false } }) };
  const [items, total] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Notification.countDocuments(filter),
  ]);
  return { items, page, limit, total };
}

export const unreadCount = (userId: string) =>
  Notification.countDocuments({ userId, readAt: { $exists: false } });

export async function markRead(userId: string, id: string) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, "Notification not found");
  // filtering by userId too means you can't touch other people's notifications
  const res = await Notification.updateOne({ _id: id, userId }, { readAt: new Date() });
  if (res.matchedCount === 0) throw new HttpError(404, "Notification not found");
}

export const markAllRead = (userId: string) =>
  Notification.updateMany({ userId, readAt: { $exists: false } }, { readAt: new Date() });