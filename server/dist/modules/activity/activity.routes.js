"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const asyncHandler_1 = require("../../utils/asyncHandler");
const activity_service_1 = require("./activity.service");
const query = zod_1.z.object({
    page: zod_1.z.coerce.number().int().min(1).default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(100).default(20),
});
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { page, limit } = query.parse(req.query);
    res.json(await (0, activity_service_1.listActivity)(req.params.workspaceId, page, limit));
}));
exports.default = router;
