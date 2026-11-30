"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAuth = void 0;
const httpError_1 = require("../utils/httpError");
const tokens_1 = require("../utils/tokens");
const requireAuth = (req, _res, next) => {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer "))
        throw new httpError_1.HttpError(401, "Missing access token");
    try {
        req.user = { id: (0, tokens_1.verifyAccessToken)(header.slice(7)) };
    }
    catch {
        throw new httpError_1.HttpError(401, "Invalid or expired access token");
    }
    next();
};
exports.requireAuth = requireAuth;
