"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = void 0;
const client_1 = require("@prisma/client");
const zod_1 = require("zod");
const httpError_1 = require("../utils/httpError");
const errorHandler = (err, _req, res, _next) => {
    if (err instanceof zod_1.ZodError) {
        res.status(400).json({
            error: {
                message: "Validation failed",
                details: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
            },
        });
        return;
    }
    if (err instanceof httpError_1.HttpError) {
        res.status(err.status).json({ error: { message: err.message, details: err.details } });
        return;
    }
    if (err instanceof client_1.Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        res.status(409).json({ error: { message: "Resource already exists" } });
        return;
    }
    console.error(err);
    res.status(500).json({ error: { message: "Internal server error" } });
};
exports.errorHandler = errorHandler;
