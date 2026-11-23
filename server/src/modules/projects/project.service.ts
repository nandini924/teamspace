import { prisma } from "../../lib/prisma";
import { HttpError } from "../../utils/httpError";

export async function getProject(workspaceId: string, id: string) {
  const project = await prisma.project.findFirst({ where: { id, workspaceId } });
  if (!project) throw new HttpError(404, "Project not found");
  return project;
}

export const listProjects = (workspaceId: string) =>
  prisma.project.findMany({
    where: { workspaceId },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { tasks: true } } },
  });

export const createProject = (workspaceId: string, name: string) =>
  prisma.project.create({ data: { workspaceId, name } });

export async function updateProject(workspaceId: string, id: string, name: string) {
  await getProject(workspaceId, id);
  return prisma.project.update({ where: { id }, data: { name } });
}

export async function deleteProject(workspaceId: string, id: string) {
  await getProject(workspaceId, id);
  await prisma.project.delete({ where: { id } });
}