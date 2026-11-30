"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Notification = void 0;
const mongoose_1 = require("mongoose");
const notificationSchema = new mongoose_1.Schema({
    userId: { type: String, required: true },
    workspaceId: { type: String, required: true },
    type: { type: String, required: true },
    message: { type: String, required: true },
    link: { type: mongoose_1.Schema.Types.Mixed, default: {} }, // { projectId, taskId }
    readAt: Date,
}, { timestamps: { createdAt: true, updatedAt: false } });
notificationSchema.index({ userId: 1, createdAt: -1 });
exports.Notification = (0, mongoose_1.model)("Notification", notificationSchema);
