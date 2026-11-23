import { RequestHandler } from "express";
import { HttpError } from "../utils/httpError";
import { verifyAccessToken } from "../utils/tokens";

export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) throw new HttpError(401, "Missing access token");
  try {
    req.user = { id: verifyAccessToken(header.slice(7)) };
  } catch {
    throw new HttpError(401, "Invalid or expired access token");
  }
  next();
};