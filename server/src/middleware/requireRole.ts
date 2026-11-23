import { RequestHandler } from "express";
import type { Role } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../utils/asyncHandler";
import { HttpError } from "../utils/httpError";

const rank: Record<Role, number> = { MEMBER: 1, ADMIN: 2, OWNER: 3 };

export const requireRole = (min: Role = "MEMBER"): RequestHandler =>
  asyncHandler(async (req, _res, next) => {
    const workspaceId = req.params.workspaceId as string;
    const membership =
      req.membership ??
      (await prisma.membership.findUnique({
        where: { userId_workspaceId: { userId: req.user!.id, workspaceId } },
        select: { role: true },
      }));

    // 404, not 403: don't reveal that the workspace exists
    if (!membership) throw new HttpError(404, "Workspace not found");
    if (rank[membership.role] < rank[min]) throw new HttpError(403, "Insufficient permissions");

    req.membership = membership;
    next();
  });