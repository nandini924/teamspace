import crypto from "crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env";

export const signAccessToken = (userId: string) =>
  jwt.sign({ sub: userId }, env.JWT_ACCESS_SECRET, { expiresIn: 15 * 60 });

export const verifyAccessToken = (token: string): string => {
  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as jwt.JwtPayload;
  return payload.sub as string;
};

export const generateToken = () => crypto.randomBytes(32).toString("hex");

export const hashToken = (token: string) =>
  crypto.createHash("sha256").update(token).digest("hex");