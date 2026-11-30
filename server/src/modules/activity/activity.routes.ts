import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../../utils/asyncHandler";
import { listActivity } from "./activity.service";

const query = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const router = Router({ mergeParams: true });

router.get("/", asyncHandler(async (req, res) => {
  const { page, limit } = query.parse(req.query);
  res.json(await listActivity(req.params.workspaceId as string, page, limit));
}));

export default router;