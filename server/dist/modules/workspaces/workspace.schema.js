"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.acceptInviteSchema = exports.updateRoleSchema = exports.inviteSchema = exports.createWorkspaceSchema = void 0;
const zod_1 = require("zod");
exports.createWorkspaceSchema = zod_1.z.object({ name: zod_1.z.string().trim().min(1).max(100) });
exports.inviteSchema = zod_1.z.object({
    email: zod_1.z.string().trim().toLowerCase().email(),
    role: zod_1.z.enum(["ADMIN", "MEMBER"]).default("MEMBER"),
});
exports.updateRoleSchema = zod_1.z.object({ role: zod_1.z.enum(["ADMIN", "MEMBER"]) });
exports.acceptInviteSchema = zod_1.z.object({ token: zod_1.z.string().min(1) });
