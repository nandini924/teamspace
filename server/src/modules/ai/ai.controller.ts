import { asyncHandler } from "../../utils/asyncHandler";
import * as svc from "./ai.service";

export const ping = asyncHandler(async (req, res) => {
  const result = await svc.complete({
    userId: req.user!.id,
    workspaceId: req.params.workspaceId as string,
    feature: "ping",
    system: "You are a concise assistant inside TeamSpace, a team project management tool.",
    messages: [{ role: "user", content: req.body.prompt }],
    maxTokens: 1000,
  });
  res.json(result);
});

export const usage = asyncHandler(async (req, res) => {
  res.json(await svc.getUsage(req.user!.id));
});