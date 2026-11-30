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
const express_1 = require("express");
const zod_1 = require("zod");
const requireAuth_1 = require("../../middleware/requireAuth");
const asyncHandler_1 = require("../../utils/asyncHandler");
const svc = __importStar(require("./notification.service"));
const query = zod_1.z.object({
    unread: zod_1.z.enum(["true", "false"]).optional(),
    page: zod_1.z.coerce.number().int().min(1).default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(100).default(20),
});
const router = (0, express_1.Router)();
router.use(requireAuth_1.requireAuth);
router.get("/", (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const q = query.parse(req.query);
    res.json(await svc.listNotifications(req.user.id, q.unread === "true", q.page, q.limit));
}));
router.get("/unread-count", (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    res.json({ count: await svc.unreadCount(req.user.id) });
}));
router.patch("/read-all", (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    await svc.markAllRead(req.user.id);
    res.status(204).end();
}));
router.patch("/:id/read", (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    await svc.markRead(req.user.id, req.params.id);
    res.status(204).end();
}));
exports.default = router;
