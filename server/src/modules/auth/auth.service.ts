import bcrypt from "bcrypt";
import { prisma } from "../../lib/prisma";
import { HttpError } from "../../utils/httpError";
import { generateToken, hashToken, signAccessToken } from "../../utils/tokens";
import { LoginInput, RegisterInput } from "./auth.schema";

const REFRESH_DAYS = 7;
const publicUser = { id: true, name: true, email: true, createdAt: true } as const;

async function issueTokens(userId: string) {
  const refreshToken = generateToken();
  await prisma.refreshToken.create({
    data: {
      tokenHash: hashToken(refreshToken),
      userId,
      expiresAt: new Date(Date.now() + REFRESH_DAYS * 24 * 60 * 60 * 1000),
    },
  });
  return { accessToken: signAccessToken(userId), refreshToken };
}

export async function register({ name, email, password }: RegisterInput) {
  const exists = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (exists) throw new HttpError(409, "Email already in use");

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: { name, email, passwordHash },
    select: publicUser,
  });
  return { user, ...(await issueTokens(user.id)) };
}

export async function login({ email, password }: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!user || !ok) throw new HttpError(401, "Invalid email or password");

  const { passwordHash: _omit, ...safeUser } = user;
  return { user: safeUser, ...(await issueTokens(user.id)) };
}

export async function refresh(rawToken: string) {
  const record = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashToken(rawToken) },
  });
  if (!record) throw new HttpError(401, "Invalid refresh token");

  // A revoked token being reused means it may be stolen: kill all sessions
  if (record.revokedAt) {
    await prisma.refreshToken.updateMany({
      where: { userId: record.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    throw new HttpError(401, "Refresh token reuse detected");
  }
  if (record.expiresAt < new Date()) throw new HttpError(401, "Refresh token expired");

  // Atomic rotate: only one request can revoke this token
  const { count } = await prisma.refreshToken.updateMany({
    where: { id: record.id, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  if (count === 0) throw new HttpError(401, "Invalid refresh token");

  return issueTokens(record.userId);
}

export async function logout(rawToken: string) {
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashToken(rawToken), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: publicUser });
  if (!user) throw new HttpError(401, "User no longer exists");
  return user;
}