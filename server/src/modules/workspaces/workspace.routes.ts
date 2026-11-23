import { Router } from "express";
import { requireAuth } from "../../middleware/requireAuth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";
import * as c from "./workspace.controller";
import {
  acceptInviteSchema,
  createWorkspaceSchema,
  inviteSchema,
  updateRoleSchema,
} from "./workspace.schema";

export const workspaceRouter = Router();
workspaceRouter.use(requireAuth);
workspaceRouter.post("/", validate(createWorkspaceSchema), c.create);
workspaceRouter.get("/", c.list);
workspaceRouter.get("/:workspaceId", requireRole("MEMBER"), c.get);
workspaceRouter.delete("/:workspaceId", requireRole("OWNER"), c.remove);
workspaceRouter.get("/:workspaceId/members", requireRole("MEMBER"), c.members);
workspaceRouter.post("/:workspaceId/invitations", requireRole("ADMIN"), validate(inviteSchema), c.invite);
workspaceRouter.patch("/:workspaceId/members/:userId", requireRole("OWNER"), validate(updateRoleSchema), c.changeRole);
workspaceRouter.delete("/:workspaceId/members/:userId", requireRole("MEMBER"), c.removeMember);

export const invitationRouter = Router();
invitationRouter.post("/accept", requireAuth, validate(acceptInviteSchema), c.acceptInvite);