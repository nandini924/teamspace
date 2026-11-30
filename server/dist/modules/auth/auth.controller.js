"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.me = exports.logout = exports.refresh = exports.login = exports.register = void 0;
const env_1 = require("../../config/env");
const asyncHandler_1 = require("../../utils/asyncHandler");
const httpError_1 = require("../../utils/httpError");
const authService = __importStar(require("./auth.service"));
const COOKIE = "refreshToken";
const isProd = env_1.env.NODE_ENV === "production";
const cookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax", // "none" needed when client and API are on different domains
    path: "/auth",
    maxAge: 7 * 24 * 60 * 60 * 1000,
};
exports.register = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { user, accessToken, refreshToken } = await authService.register(req.body);
    res.cookie(COOKIE, refreshToken, cookieOptions);
    res.status(201).json({ user, accessToken });
});
exports.login = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { user, accessToken, refreshToken } = await authService.login(req.body);
    res.cookie(COOKIE, refreshToken, cookieOptions);
    res.json({ user, accessToken });
});
exports.refresh = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const raw = req.cookies?.[COOKIE];
    if (!raw)
        throw new httpError_1.HttpError(401, "No refresh token");
    const { accessToken, refreshToken } = await authService.refresh(raw);
    res.cookie(COOKIE, refreshToken, cookieOptions);
    res.json({ accessToken });
});
exports.logout = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const raw = req.cookies?.[COOKIE];
    if (raw)
        await authService.logout(raw);
    res.clearCookie(COOKIE, { path: "/auth" });
    res.status(204).end();
});
exports.me = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    res.json({ user: await authService.getMe(req.user.id) });
});
