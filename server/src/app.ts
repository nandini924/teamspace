import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { env } from "./config/env";
import { errorHandler } from "./middleware/errorHandler";
import { requireAuth } from "./middleware/requireAuth";
import { requireRole } from "./middleware/requireRole";
import authRoutes from "./modules/auth/auth.routes";
import projectRoutes from "./modules/projects/project.routes";
import { invitationRouter, workspaceRouter } from "./modules/workspaces/workspace.routes";
import { HttpError } from "./utils/httpError";
import activityRoutes from "./modules/activity/activity.routes";
import notificationRoutes from "./modules/notifications/notification.routes";
import helmet from "helmet";
import { authLimiter } from "./middleware/rateLimit";
import aiRoutes from "./modules/ai/ai.routes";
import { aiLimiter } from "./middleware/rateLimit";

export const app = express();
app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});
app.use("/auth/login", authLimiter);
app.use("/auth/register", authLimiter);
app.use("/auth", authRoutes);
app.use("/invitations", invitationRouter);
app.use("/workspaces/:workspaceId/projects", requireAuth, requireRole("MEMBER"), projectRoutes);
app.use("/workspaces", workspaceRouter);
app.use("/workspaces/:workspaceId/ai", requireAuth, requireRole("MEMBER"), aiLimiter, aiRoutes);

app.use("/workspaces/:workspaceId/activity", requireAuth, requireRole("MEMBER"), activityRoutes);
app.use("/notifications", notificationRoutes);
app.use((_req, _res, next) => next(new HttpError(404, "Route not found")));
app.use(errorHandler);    