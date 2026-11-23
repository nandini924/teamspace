import type { Role } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { HttpError } from "../../utils/httpError";
import { generateToken, hashToken } from "../../utils/tokens";

const key = (userId: string, workspaceId: string) => ({
  userId_workspaceId: { userId, workspaceId },
});

// A nested create runs as a single transaction: workspace and OWNER membership both succeed or both fail.
export const createWorkspace = (userId: string, name: string) =>
  prisma.workspace.create({
    data: { name, memberships: { create: { userId, role: "OWNER" } } },
  });

export async function listWorkspaces(userId: string) {
  const rows = await prisma.membership.findMany({
    where: { userId },
    include: { workspace: true },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((r) => ({ ...r.workspace, role: r.role }));
}

export const getWorkspace = (id: string) =>
  prisma.workspace.findUniqueOrThrow({
    where: { id },
    include: { _count: { select: { memberships: true, projects: true } } },
  });

export const deleteWorkspace = (id: string) => prisma.workspace.delete({ where: { id } });

export const listMembers = (workspaceId: string) =>
  prisma.membership.findMany({
    where: { workspaceId },
    select: {
      role: true,
      createdAt: true,
      user: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: "asc" },
  });

export async function createInvitation(
  workspaceId: string,
  invitedById: string,
  actorRole: Role,
  email: string,
  role: "ADMIN" | "MEMBER"
) {
  if (role === "ADMIN" && actorRole !== "OWNER") {
    throw new HttpError(403, "Only the owner can invite admins");
  }
  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    const member = await prisma.membership.findUnique({ where: key(existing.id, workspaceId) });
    if (member) throw new HttpError(409, "User is already a member");
  }

  const token = generateToken();
  const invitation = await prisma.invitation.create({
    data: {
      email,
      role,
      workspaceId,
      invitedById,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });
  // The raw token is returned only because there's no email service yet.
  // Later: email it and stop returning it.
  return { id: invitation.id, email, role, expiresAt: invitation.expiresAt, token };
}

export async function acceptInvitation(userId: string, token: string) {
  const inv = await prisma.invitation.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!inv || inv.acceptedAt || inv.expiresAt < new Date()) {
    throw new HttpError(400, "Invalid or expired invitation");
  }
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (user.email !== inv.email) {
    throw new HttpError(403, "This invitation was sent to a different email");
  }

  await prisma.$transaction([
    prisma.membership.upsert({
      where: key(userId, inv.workspaceId),
      update: {},
      create: { userId, workspaceId: inv.workspaceId, role: inv.role },
    }),
    prisma.invitation.update({ where: { id: inv.id }, data: { acceptedAt: new Date() } }),
  ]);
  return { workspaceId: inv.workspaceId };
}

export async function updateMemberRole(workspaceId: string, targetId: string, role: Role) {
  const target = await prisma.membership.findUnique({ where: key(targetId, workspaceId) });
  if (!target) throw new HttpError(404, "Member not found");
  if (target.role === "OWNER") throw new HttpError(400, "The owner's role cannot be changed");
  return prisma.membership.update({ where: key(targetId, workspaceId), data: { role } });
}

export async function removeMember(
  workspaceId: string,
  actor: { id: string; role: Role },
  targetId: string
) {
  const target = await prisma.membership.findUnique({ where: key(targetId, workspaceId) });
  if (!target) throw new HttpError(404, "Member not found");
  if (target.role === "OWNER") throw new HttpError(400, "The owner cannot be removed");

  const isSelf = actor.id === targetId;
  if (actor.role === "MEMBER" && !isSelf) throw new HttpError(403, "Insufficient permissions");
  if (actor.role === "ADMIN" && !isSelf && target.role !== "MEMBER") {
    throw new HttpError(403, "Admins can only remove members");
  }

  await prisma.$transaction([
    prisma.task.updateMany({
      where: { assigneeId: targetId, project: { workspaceId } },
      data: { assigneeId: null },
    }),
    prisma.membership.delete({ where: key(targetId, workspaceId) }),
  ]);
}