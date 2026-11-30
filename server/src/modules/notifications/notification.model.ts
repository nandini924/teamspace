import { Schema, model } from "mongoose";

const notificationSchema = new Schema(
  {
    userId: { type: String, required: true },
    workspaceId: { type: String, required: true },
    type: { type: String, required: true },
    message: { type: String, required: true },
    link: { type: Schema.Types.Mixed, default: {} }, // { projectId, taskId }
    readAt: Date,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
notificationSchema.index({ userId: 1, createdAt: -1 });

export const Notification = model("Notification", notificationSchema);