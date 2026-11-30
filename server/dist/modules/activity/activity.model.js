"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Activity = void 0;
const mongoose_1 = require("mongoose");
const activitySchema = new mongoose_1.Schema({
    workspaceId: { type: String, required: true },
    projectId: String,
    actorId: { type: String, required: true },
    type: { type: String, required: true }, // "task.created", "task.status_changed", ...
    entityId: String,
    meta: { type: mongoose_1.Schema.Types.Mixed, default: {} }, // shape differs per type
}, { timestamps: { createdAt: true, updatedAt: false } });
activitySchema.index({ workspaceId: 1, createdAt: -1 }); // the feed query
exports.Activity = (0, mongoose_1.model)("Activity", activitySchema);
