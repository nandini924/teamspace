import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../../middleware/requireAuth";
import { asyncHandler } from "../../utils/asyncHandler";
import * as svc from "./notification.service";

const query = z.object({
  unread: z.enum(["true", "false"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const router = Router();
router.use(requireAuth);

router.get("/", asyncHandler(async (req, res) => {
  const q = query.parse(req.query);
  res.json(await svc.listNotifications(req.user!.id, q.unread === "true", q.page, q.limit));
}));

router.get("/unread-count", asyncHandler(async (req, res) => {
  res.json({ count: await svc.unreadCount(req.user!.id) });
}));

router.patch("/read-all", asyncHandler(async (req, res) => {
  await svc.markAllRead(req.user!.id);
  res.status(204).end();
}));

router.patch("/:id/read", asyncHandler(async (req, res) => {
  await svc.markRead(req.user!.id, req.params.id as string);
  res.status(204).end();
}));

export default router;