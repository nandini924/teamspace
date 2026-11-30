"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listTasksQuery = exports.updateTaskSchema = exports.createTaskSchema = void 0;
const zod_1 = require("zod");
const status = zod_1.z.enum(["TODO", "IN_PROGRESS", "DONE"]);
const priority = zod_1.z.enum(["LOW", "MEDIUM", "HIGH"]);
exports.createTaskSchema = zod_1.z.object({
    title: zod_1.z.string().trim().min(1).max(200),
    description: zod_1.z.string().max(5000).nullable().optional(),
    status: status.optional(),
    priority: priority.optional(),
    assigneeId: zod_1.z.string().nullable().optional(),
    dueDate: zod_1.z.coerce.date().nullable().optional(),
});
exports.updateTaskSchema = exports.createTaskSchema.partial();
exports.listTasksQuery = zod_1.z.object({
    status: status.optional(),
    priority: priority.optional(),
    assigneeId: zod_1.z.string().optional(),
    search: zod_1.z.string().trim().min(1).optional(),
    page: zod_1.z.coerce.number().int().min(1).default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(100).default(20),
    sort: zod_1.z.enum(["createdAt", "dueDate", "priority"]).default("createdAt"),
    order: zod_1.z.enum(["asc", "desc"]).default("desc"),
});
