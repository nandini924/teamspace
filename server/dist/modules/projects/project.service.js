"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createProject = exports.listProjects = void 0;
exports.getProject = getProject;
exports.updateProject = updateProject;
exports.deleteProject = deleteProject;
const prisma_1 = require("../../lib/prisma");
const httpError_1 = require("../../utils/httpError");
async function getProject(workspaceId, id) {
    const project = await prisma_1.prisma.project.findFirst({ where: { id, workspaceId } });
    if (!project)
        throw new httpError_1.HttpError(404, "Project not found");
    return project;
}
const listProjects = (workspaceId) => prisma_1.prisma.project.findMany({
    where: { workspaceId },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { tasks: true } } },
});
exports.listProjects = listProjects;
const createProject = (workspaceId, name) => prisma_1.prisma.project.create({ data: { workspaceId, name } });
exports.createProject = createProject;
async function updateProject(workspaceId, id, name) {
    await getProject(workspaceId, id);
    return prisma_1.prisma.project.update({ where: { id }, data: { name } });
}
async function deleteProject(workspaceId, id) {
    await getProject(workspaceId, id);
    await prisma_1.prisma.project.delete({ where: { id } });
}
