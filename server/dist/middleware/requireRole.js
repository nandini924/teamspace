"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireRole = void 0;
const prisma_1 = require("../lib/prisma");
const asyncHandler_1 = require("../utils/asyncHandler");
const httpError_1 = require("../utils/httpError");
const rank = { MEMBER: 1, ADMIN: 2, OWNER: 3 };
const requireRole = (min = "MEMBER") => (0, asyncHandler_1.asyncHandler)(async (req, _res, next) => {
    const workspaceId = req.params.workspaceId;
    const membership = req.membership ??
        (await prisma_1.prisma.membership.findUnique({
            where: { userId_workspaceId: { userId: req.user.id, workspaceId } },
            select: { role: true },
        }));
    // 404, not 403: don't reveal that the workspace exists
    if (!membership)
        throw new httpError_1.HttpError(404, "Workspace not found");
    if (rank[membership.role] < rank[min])
        throw new httpError_1.HttpError(403, "Insufficient permissions");
    req.membership = membership;
    next();
});
exports.requireRole = requireRole;
