import { prisma } from "../../lib/prisma";
import { Activity } from "./activity.model";

type Entry = {
  workspaceId: string;
  projectId?: string;
  actorId: string;
  type: string;
  entityId?: string;
  meta?: Record<string, unknown>;
};

// Fire-and-forget: a logging failure must never break the user's request
export function logActivity(entry: Entry) {
  Activity.create(entry).catch((err) => console.error("activity log failed:", err.message));
}

export async function listActivity(workspaceId: string, page: number, limit: number) {
  const [items, total] = await Promise.all([
    Activity.find({ workspaceId })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Activity.countDocuments({ workspaceId }),
  ]);

  // Mongo has no joins, so fetch actor names from Postgres in ONE query
  const ids = [...new Set(items.map((i) => i.actorId))];
  const users = await prisma.user.findMany({
    where: { id: { in: ids } },
    select: { id: true, name: true },
  });
  const names = new Map(users.map((u) => [u.id, u.name]));

  return {
    items: items.map((i) => ({ ...i, actorName: names.get(i.actorId) ?? "Deleted user" })),
    page, limit, total,
  };
}