"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listCommentsQuery = exports.commentSchema = void 0;
const zod_1 = require("zod");
exports.commentSchema = zod_1.z.object({ body: zod_1.z.string().trim().min(1).max(2000) });
exports.listCommentsQuery = zod_1.z.object({
    page: zod_1.z.coerce.number().int().min(1).default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(100).default(20),
});
