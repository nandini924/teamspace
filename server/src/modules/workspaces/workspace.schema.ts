import { z } from "zod";

export const createWorkspaceSchema = z.object({ name: z.string().trim().min(1).max(100) });

export const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  role: z.enum(["ADMIN", "MEMBER"]).default("MEMBER"),
});

export const updateRoleSchema = z.object({ role: z.enum(["ADMIN", "MEMBER"]) });

export const acceptInviteSchema = z.object({ token: z.string().min(1) });