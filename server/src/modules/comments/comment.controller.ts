import { Request } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { listCommentsQuery } from "./comment.schema";
import * as svc from "./comment.service";

const ids = (req: Request) => ({
  workspaceId: req.params.workspaceId as string,
  projectId: req.params.projectId as string,
  taskId: req.params.taskId as string,
  commentId: req.params.commentId as string,
});

export const list = asyncHandler(async (req, res) => {
  const { workspaceId, projectId, taskId } = ids(req);
  const { page, limit } = listCommentsQuery.parse(req.query);
  res.json(await svc.listComments(workspaceId, projectId, taskId, page, limit));
});

export const create = asyncHandler(async (req, res) => {
  const { workspaceId, projectId, taskId } = ids(req);
  res.status(201).json(
    await svc.createComment(workspaceId, projectId, taskId, req.user!.id, req.body.body)
  );
});

export const update = asyncHandler(async (req, res) => {
  const { workspaceId, projectId, taskId, commentId } = ids(req);
  res.json(
    await svc.updateComment(workspaceId, projectId, taskId, commentId, req.user!.id, req.body.body)
  );
});

export const remove = asyncHandler(async (req, res) => {
  const { workspaceId, projectId, taskId, commentId } = ids(req);
  await svc.deleteComment(workspaceId, projectId, taskId, commentId, {
    id: req.user!.id,
    role: req.membership!.role,
  });
  res.status(204).end();
});