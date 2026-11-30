"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listMembers = exports.deleteWorkspace = exports.getWorkspace = exports.createWorkspace = void 0;
exports.listWorkspaces = listWorkspaces;
exports.createInvitation = createInvitation;
exports.acceptInvitation = acceptInvitation;
exports.updateMemberRole = updateMemberRole;
exports.removeMember = removeMember;
const prisma_1 = require("../../lib/prisma");
const httpError_1 = require("../../utils/httpError");
const tokens_1 = require("../../utils/tokens");
const key = (userId, workspaceId) => ({
    userId_workspaceId: { userId, workspaceId },
});
// A nested create runs as a single transaction: workspace and OWNER membership both succeed or both fail.
const createWorkspace = (userId, name) => prisma_1.prisma.workspace.create({
    data: { name, memberships: { create: { userId, role: "OWNER" } } },
});
exports.createWorkspace = createWorkspace;
async function listWorkspaces(userId) {
    const rows = await prisma_1.prisma.membership.findMany({
        where: { userId },
        include: { workspace: true },
        orderBy: { createdAt: "desc" },
    });
    return rows.map((r) => ({ ...r.workspace, role: r.role }));
}
const getWorkspace = (id) => prisma_1.prisma.workspace.findUniqueOrThrow({
    where: { id },
    include: { _count: { select: { memberships: true, projects: true } } },
});
exports.getWorkspace = getWorkspace;
const deleteWorkspace = (id) => prisma_1.prisma.workspace.delete({ where: { id } });
exports.deleteWorkspace = deleteWorkspace;
const listMembers = (workspaceId) => prisma_1.prisma.membership.findMany({
    where: { workspaceId },
    select: {
        role: true,
        createdAt: true,
        user: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: "asc" },
});
exports.listMembers = listMembers;
async function createInvitation(workspaceId, invitedById, actorRole, email, role) {
    if (role === "ADMIN" && actorRole !== "OWNER") {
        throw new httpError_1.HttpError(403, "Only the owner can invite admins");
    }
    const existing = await prisma_1.prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) {
        const member = await prisma_1.prisma.membership.findUnique({ where: key(existing.id, workspaceId) });
        if (member)
            throw new httpError_1.HttpError(409, "User is already a member");
    }
    const token = (0, tokens_1.generateToken)();
    const invitation = await prisma_1.prisma.invitation.create({
        data: {
            email,
            role,
            workspaceId,
            invitedById,
            tokenHash: (0, tokens_1.hashToken)(token),
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
    });
    // The raw token is returned only because there's no email service yet.
    // Later: email it and stop returning it.
    return { id: invitation.id, email, role, expiresAt: invitation.expiresAt, token };
}
async function acceptInvitation(userId, token) {
    const inv = await prisma_1.prisma.invitation.findUnique({ where: { tokenHash: (0, tokens_1.hashToken)(token) } });
    if (!inv || inv.acceptedAt || inv.expiresAt < new Date()) {
        throw new httpError_1.HttpError(400, "Invalid or expired invitation");
    }
    const user = await prisma_1.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (user.email !== inv.email) {
        throw new httpError_1.HttpError(403, "This invitation was sent to a different email");
    }
    await prisma_1.prisma.$transaction([
        prisma_1.prisma.membership.upsert({
            where: key(userId, inv.workspaceId),
            update: {},
            create: { userId, workspaceId: inv.workspaceId, role: inv.role },
        }),
        prisma_1.prisma.invitation.update({ where: { id: inv.id }, data: { acceptedAt: new Date() } }),
    ]);
    return { workspaceId: inv.workspaceId };
}
async function updateMemberRole(workspaceId, targetId, role) {
    const target = await prisma_1.prisma.membership.findUnique({ where: key(targetId, workspaceId) });
    if (!target)
        throw new httpError_1.HttpError(404, "Member not found");
    if (target.role === "OWNER")
        throw new httpError_1.HttpError(400, "The owner's role cannot be changed");
    return prisma_1.prisma.membership.update({ where: key(targetId, workspaceId), data: { role } });
}
async function removeMember(workspaceId, actor, targetId) {
    const target = await prisma_1.prisma.membership.findUnique({ where: key(targetId, workspaceId) });
    if (!target)
        throw new httpError_1.HttpError(404, "Member not found");
    if (target.role === "OWNER")
        throw new httpError_1.HttpError(400, "The owner cannot be removed");
    const isSelf = actor.id === targetId;
    if (actor.role === "MEMBER" && !isSelf)
        throw new httpError_1.HttpError(403, "Insufficient permissions");
    if (actor.role === "ADMIN" && !isSelf && target.role !== "MEMBER") {
        throw new httpError_1.HttpError(403, "Admins can only remove members");
    }
    await prisma_1.prisma.$transaction([
        prisma_1.prisma.task.updateMany({
            where: { assigneeId: targetId, project: { workspaceId } },
            data: { assigneeId: null },
        }),
        prisma_1.prisma.membership.delete({ where: key(targetId, workspaceId) }),
    ]);
}
