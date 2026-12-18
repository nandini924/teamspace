import { Router } from "express";
import { validate } from "../../middleware/validate";
import * as c from "./ai.controller";
import * as svc from "./ai.service";
import { pingSchema } from "./ai.schema";
import { subtasksInput } from "./ai.schema";
import { asyncHandler } from "../../utils/asyncHandler";

const router = Router({ mergeParams: true });

router.post("/ping", validate(pingSchema), c.ping);
router.get("/usage", c.usage);
router.post("/tasks/:taskId/summary", c.summarize);
router.post("/subtasks", validate(subtasksInput), c.subtasks);

export default router;
export const subtasks = asyncHandler(async (req, res) => {
  const result = await svc.generateSubtasks({
    userId: req.user!.id,
    workspaceId: req.params.workspaceId as string,
    ...req.body, // already validated and defaulted by subtasksInput
  });
  res.json({ subtasks: result });
});