import { env } from "../../config/env";
import { asyncHandler } from "../../utils/asyncHandler";
import * as svc from "./ai.service";
import { HttpError } from "../../utils/httpError";

export const ping = asyncHandler(async (req, res) => {
  const result = await svc.complete({
    userId: req.user!.id,
    workspaceId: req.params.workspaceId as string,
    feature: "ping",
    system: "You are a concise assistant inside TeamSpace, a team project management tool.",
    messages: [{ role: "user", content: req.body.prompt }],
    maxTokens: 1000,
    model: env.GEMINI_MODEL,
  });
  res.json(result);
});

export const usage = asyncHandler(async (req, res) => {
  res.json(await svc.getUsage(req.user!.id));
});

export const summarize = asyncHandler(async (req, res) => {
  // If the browser closes the connection, stop the Gemini call so we stop paying for tokens
  const abort = new AbortController();
  res.on("close", () => abort.abort());

  const chunks = await svc.summarizeTask({
    userId: req.user!.id,
    workspaceId: req.params.workspaceId as string,
    taskId: req.params.taskId as string,
    signal: abort.signal,
  });

  // Headers are sent only when the FIRST piece of text arrives. A provider error
  // before that point still becomes a proper JSON error (502, 503...), not a broken stream.
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no", // stops proxies like nginx from holding the stream back
    });
    res.flushHeaders();
  };

  try {
    for await (const text of chunks) {
      start();
      // JSON-encode each piece so line breaks inside the text can't break the SSE format
      res.write(`data: ${JSON.stringify({ text })}\n\n`);
    }
  } catch (err) {
    if (!started) throw err; // nothing sent yet: the error handler replies with JSON
    if (!res.writableEnded && !res.destroyed) {
      const message = err instanceof HttpError ? err.message : "The stream failed.";
      res.write(`event: error\ndata: ${JSON.stringify({ message })}\n\n`);
      res.end();
    }
    return;
  }

  if (!started) throw new HttpError(422, "The AI could not produce a summary for that task.");
  res.write("event: done\ndata: {}\n\n");
  res.end();
});

export const subtasks = asyncHandler(async (req, res) => {
  const result = await svc.generateSubtasks({
    userId: req.user!.id,
    workspaceId: req.params.workspaceId as string,
    ...req.body, // already validated and defaulted by subtasksInput
  });
  res.json({ subtasks: result });
});