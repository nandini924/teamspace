import type { Server as HttpServer } from "http";
import { Server } from "socket.io";
import { env } from "../config/env";
import { prisma } from "../lib/prisma";
import { verifyAccessToken } from "../utils/tokens";

let io: Server | null = null;

export function initSockets(httpServer: HttpServer) {
  io = new Server(httpServer, {
    cors: { origin: env.CLIENT_URL, credentials: true },
  });

  // Runs once per connection: reject anyone without a valid access token
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (typeof token !== "string") throw new Error("no token");
      socket.data.userId = verifyAccessToken(token);
      next();
    } catch {
      next(new Error("unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.data.userId as string;
    void socket.join(`user:${userId}`); // private room, used for notifications

    socket.on(
      "project:join",
      async (payload: { workspaceId?: unknown; projectId?: unknown }, ack?: (ok: boolean) => void) => {
        try {
          const { workspaceId, projectId } = payload ?? {};
          if (typeof workspaceId !== "string" || typeof projectId !== "string") {
            ack?.(false);
            return;
          }
          // Only members of the project's workspace may listen to it
          const project = await prisma.project.findFirst({
            where: {
              id: projectId,
              workspaceId,
              workspace: { memberships: { some: { userId } } },
            },
            select: { id: true },
          });
          if (!project) {
            ack?.(false);
            return;
          }
          await socket.join(`project:${projectId}`);
          ack?.(true);
        } catch {
          ack?.(false);
        }
      }
    );

    socket.on("project:leave", (projectId: unknown) => {
      if (typeof projectId === "string") void socket.leave(`project:${projectId}`);
    });
  });

  return io;
}

// Safe to call anywhere: does nothing if sockets aren't started (for example in tests)
export function emitToProject(projectId: string, event: string, payload: unknown) {
  io?.to(`project:${projectId}`).emit(event, payload);
}

export function emitToUser(userId: string, event: string, payload: unknown) {
  io?.to(`user:${userId}`).emit(event, payload);
}