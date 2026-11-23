import { CookieOptions } from "express";
import { env } from "../../config/env";
import { asyncHandler } from "../../utils/asyncHandler";
import { HttpError } from "../../utils/httpError";
import * as authService from "./auth.service";

const COOKIE = "refreshToken";
const isProd = env.NODE_ENV === "production";
const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? "none" : "lax", // "none" needed when client and API are on different domains
  path: "/auth",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

export const register = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.register(req.body);
  res.cookie(COOKIE, refreshToken, cookieOptions);
  res.status(201).json({ user, accessToken });
});

export const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.login(req.body);
  res.cookie(COOKIE, refreshToken, cookieOptions);
  res.json({ user, accessToken });
});

export const refresh = asyncHandler(async (req, res) => {
  const raw = req.cookies?.[COOKIE];
  if (!raw) throw new HttpError(401, "No refresh token");
  const { accessToken, refreshToken } = await authService.refresh(raw);
  res.cookie(COOKIE, refreshToken, cookieOptions);
  res.json({ accessToken });
});

export const logout = asyncHandler(async (req, res) => {
  const raw = req.cookies?.[COOKIE];
  if (raw) await authService.logout(raw);
  res.clearCookie(COOKIE, { path: "/auth" });
  res.status(204).end();
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: await authService.getMe(req.user!.id) });
});