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
exports.removeMember = exports.changeRole = exports.acceptInvite = exports.invite = exports.members = exports.remove = exports.get = exports.list = exports.create = void 0;
const asyncHandler_1 = require("../../utils/asyncHandler");
const svc = __importStar(require("./workspace.service"));
exports.create = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    res.status(201).json(await svc.createWorkspace(req.user.id, req.body.name));
});
exports.list = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    res.json(await svc.listWorkspaces(req.user.id));
});
exports.get = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const workspace = await svc.getWorkspace(req.params.workspaceId);
    res.json({ ...workspace, role: req.membership.role });
});
exports.remove = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    await svc.deleteWorkspace(req.params.workspaceId);
    res.status(204).end();
});
exports.members = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    res.json(await svc.listMembers(req.params.workspaceId));
});
exports.invite = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const result = await svc.createInvitation(req.params.workspaceId, req.user.id, req.membership.role, req.body.email, req.body.role);
    res.status(201).json(result);
});
exports.acceptInvite = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    res.json(await svc.acceptInvitation(req.user.id, req.body.token));
});
exports.changeRole = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const m = await svc.updateMemberRole(req.params.workspaceId, req.params.userId, req.body.role);
    res.json(m);
});
exports.removeMember = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    await svc.removeMember(req.params.workspaceId, { id: req.user.id, role: req.membership.role }, req.params.userId);
    res.status(204).end();
});
