import { asyncHandler } from "../../utils/asyncHandler";
import * as svc from "./workspace.service";

export const create = asyncHandler(async (req, res) => {
  res.status(201).json(await svc.createWorkspace(req.user!.id, req.body.name));
});

export const list = asyncHandler(async (req, res) => {
  res.json(await svc.listWorkspaces(req.user!.id));
});

export const get = asyncHandler(async (req, res) => {
  const workspace = await svc.getWorkspace(req.params.workspaceId as string);
  res.json({ ...workspace, role: req.membership!.role });
});

export const remove = asyncHandler(async (req, res) => {
  await svc.deleteWorkspace(req.params.workspaceId as string);
  res.status(204).end();
});

export const members = asyncHandler(async (req, res) => {
  res.json(await svc.listMembers(req.params.workspaceId as string));
});

export const invite = asyncHandler(async (req, res) => {
  const result = await svc.createInvitation(
    req.params.workspaceId as string,
    req.user!.id,
    req.membership!.role,
    req.body.email,
    req.body.role
  );
  res.status(201).json(result);
});

export const acceptInvite = asyncHandler(async (req, res) => {
  res.json(await svc.acceptInvitation(req.user!.id, req.body.token));
});

export const changeRole = asyncHandler(async (req, res) => {
  const m = await svc.updateMemberRole(
    req.params.workspaceId as string,
    req.params.userId as string,
    req.body.role
  );
  res.json(m);
});

export const removeMember = asyncHandler(async (req, res) => {
  await svc.removeMember(
    req.params.workspaceId as string,
    { id: req.user!.id, role: req.membership!.role },
    req.params.userId as string
  );
  res.status(204).end();
});