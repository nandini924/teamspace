"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.invitationRouter = exports.workspaceRouter = void 0;
const express_1 = require("express");
const requireAuth_1 = require("../../middleware/requireAuth");
const requireRole_1 = require("../../middleware/requireRole");
const validate_1 = require("../../middleware/validate");
const c = __importStar(require("./workspace.controller"));
const workspace_schema_1 = require("./workspace.schema");
exports.workspaceRouter = (0, express_1.Router)();
exports.workspaceRouter.use(requireAuth_1.requireAuth);
exports.workspaceRouter.post("/", (0, validate_1.validate)(workspace_schema_1.createWorkspaceSchema), c.create);
exports.workspaceRouter.get("/", c.list);
exports.workspaceRouter.get("/:workspaceId", (0, requireRole_1.requireRole)("MEMBER"), c.get);
exports.workspaceRouter.delete("/:workspaceId", (0, requireRole_1.requireRole)("OWNER"), c.remove);
exports.workspaceRouter.get("/:workspaceId/members", (0, requireRole_1.requireRole)("MEMBER"), c.members);
exports.workspaceRouter.post("/:workspaceId/invitations", (0, requireRole_1.requireRole)("ADMIN"), (0, validate_1.validate)(workspace_schema_1.inviteSchema), c.invite);
exports.workspaceRouter.patch("/:workspaceId/members/:userId", (0, requireRole_1.requireRole)("OWNER"), (0, validate_1.validate)(workspace_schema_1.updateRoleSchema), c.changeRole);
exports.workspaceRouter.delete("/:workspaceId/members/:userId", (0, requireRole_1.requireRole)("MEMBER"), c.removeMember);
exports.invitationRouter = (0, express_1.Router)();
exports.invitationRouter.post("/accept", requireAuth_1.requireAuth, (0, validate_1.validate)(workspace_schema_1.acceptInviteSchema), c.acceptInvite);
