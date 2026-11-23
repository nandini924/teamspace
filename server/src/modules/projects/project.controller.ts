import { asyncHandler } from "../../utils/asyncHandler";
import * as svc from "./project.service";

const ids = (req: { params: Record<string, unknown> }) => ({
  workspaceId: req.params.workspaceId as string,
  projectId: req.params.projectId as string,
});

export const list = asyncHandler(async (req, res) => {
  res.json(await svc.listProjects(req.params.workspaceId as string));
});

export const create = asyncHandler(async (req, res) => {
  res.status(201).json(await svc.createProject(req.params.workspaceId as string, req.body.name));
});

export const get = asyncHandler(async (req, res) => {
  const { workspaceId, projectId } = ids(req);
  res.json(await svc.getProject(workspaceId, projectId));
});

export const update = asyncHandler(async (req, res) => {
  const { workspaceId, projectId } = ids(req);
  res.json(await svc.updateProject(workspaceId, projectId, req.body.name));
});

export const remove = asyncHandler(async (req, res) => {
  const { workspaceId, projectId } = ids(req);
  await svc.deleteProject(workspaceId, projectId);
  res.status(204).end();
});