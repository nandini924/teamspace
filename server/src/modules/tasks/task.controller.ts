import { Request } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import * as svc from "./task.service";
import { listTasksQuery } from "./task.schema";


const ids = (req: Request) => ({
  workspaceId: req.params.workspaceId as string,
  projectId: req.params.projectId as string,
  taskId: req.params.taskId as string,
});

export const list = asyncHandler(async (req, res) => {
  const { workspaceId, projectId } = ids(req);
  res.json(await svc.listTasks(workspaceId, projectId, listTasksQuery.parse(req.query)));
});

export const create = asyncHandler(async (req, res) => {
  const { workspaceId, projectId } = ids(req);
  res.status(201).json(await svc.createTask(workspaceId, projectId, req.user!.id, req.body));
});
export const bulkCreate = asyncHandler(async (req, res) => {
  const { workspaceId, projectId } = ids(req);
  res.status(201).json({
    items: await svc.createTasksBulk(workspaceId, projectId, req.user!.id, req.body.tasks),
  });
});
export const get = asyncHandler(async (req, res) => {
  const { workspaceId, projectId, taskId } = ids(req);
  res.json(await svc.getTask(workspaceId, projectId, taskId));
});

export const update = asyncHandler(async (req, res) => {
  const { workspaceId, projectId, taskId } = ids(req);
  res.json(await svc.updateTask(workspaceId, projectId, taskId, req.user!.id, req.body));
});

export const remove = asyncHandler(async (req, res) => {
  const { workspaceId, projectId, taskId } = ids(req);
  await svc.deleteTask(workspaceId, projectId, taskId, {
    id: req.user!.id,
    role: req.membership!.role,
  });
  res.status(204).end();
});