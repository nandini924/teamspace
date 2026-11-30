"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = register;
exports.login = login;
exports.refresh = refresh;
exports.logout = logout;
exports.getMe = getMe;
const bcrypt_1 = __importDefault(require("bcrypt"));
const prisma_1 = require("../../lib/prisma");
const httpError_1 = require("../../utils/httpError");
const tokens_1 = require("../../utils/tokens");
const REFRESH_DAYS = 7;
const publicUser = { id: true, name: true, email: true, createdAt: true };
async function issueTokens(userId) {
    const refreshToken = (0, tokens_1.generateToken)();
    await prisma_1.prisma.refreshToken.create({
        data: {
            tokenHash: (0, tokens_1.hashToken)(refreshToken),
            userId,
            expiresAt: new Date(Date.now() + REFRESH_DAYS * 24 * 60 * 60 * 1000),
        },
    });
    return { accessToken: (0, tokens_1.signAccessToken)(userId), refreshToken };
}
async function register({ name, email, password }) {
    const exists = await prisma_1.prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (exists)
        throw new httpError_1.HttpError(409, "Email already in use");
    const passwordHash = await bcrypt_1.default.hash(password, 12);
    const user = await prisma_1.prisma.user.create({
        data: { name, email, passwordHash },
        select: publicUser,
    });
    return { user, ...(await issueTokens(user.id)) };
}
async function login({ email, password }) {
    const user = await prisma_1.prisma.user.findUnique({ where: { email } });
    const ok = user && (await bcrypt_1.default.compare(password, user.passwordHash));
    if (!user || !ok)
        throw new httpError_1.HttpError(401, "Invalid email or password");
    const { passwordHash: _omit, ...safeUser } = user;
    return { user: safeUser, ...(await issueTokens(user.id)) };
}
async function refresh(rawToken) {
    const record = await prisma_1.prisma.refreshToken.findUnique({
        where: { tokenHash: (0, tokens_1.hashToken)(rawToken) },
    });
    if (!record)
        throw new httpError_1.HttpError(401, "Invalid refresh token");
    // A revoked token being reused means it may be stolen: kill all sessions
    if (record.revokedAt) {
        await prisma_1.prisma.refreshToken.updateMany({
            where: { userId: record.userId, revokedAt: null },
            data: { revokedAt: new Date() },
        });
        throw new httpError_1.HttpError(401, "Refresh token reuse detected");
    }
    if (record.expiresAt < new Date())
        throw new httpError_1.HttpError(401, "Refresh token expired");
    // Atomic rotate: only one request can revoke this token
    const { count } = await prisma_1.prisma.refreshToken.updateMany({
        where: { id: record.id, revokedAt: null },
        data: { revokedAt: new Date() },
    });
    if (count === 0)
        throw new httpError_1.HttpError(401, "Invalid refresh token");
    return issueTokens(record.userId);
}
async function logout(rawToken) {
    await prisma_1.prisma.refreshToken.updateMany({
        where: { tokenHash: (0, tokens_1.hashToken)(rawToken), revokedAt: null },
        data: { revokedAt: new Date() },
    });
}
async function getMe(userId) {
    const user = await prisma_1.prisma.user.findUnique({ where: { id: userId }, select: publicUser });
    if (!user)
        throw new httpError_1.HttpError(401, "User no longer exists");
    return user;
}
