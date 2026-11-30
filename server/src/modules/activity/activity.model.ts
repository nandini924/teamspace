import { Schema, model } from "mongoose";

const activitySchema = new Schema(
  {
    workspaceId: { type: String, required: true },
    projectId: String,
    actorId: { type: String, required: true },
    type: { type: String, required: true }, // "task.created", "task.status_changed", ...
    entityId: String,
    meta: { type: Schema.Types.Mixed, default: {} }, // shape differs per type
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
activitySchema.index({ workspaceId: 1, createdAt: -1 }); // the feed query

export const Activity = model("Activity", activitySchema);