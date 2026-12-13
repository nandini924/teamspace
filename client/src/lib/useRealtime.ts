import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { connectSocket } from "./socket";

// Used once in Layout: new notifications show up instantly
export function useUserRealtime() {
  const qc = useQueryClient();
  useEffect(() => {
    const socket = connectSocket();
    const onNew = () => void qc.invalidateQueries({ queryKey: ["notifications"] });
    socket.on("notification:new", onNew);
    return () => {
      socket.off("notification:new", onNew);
    };
  }, [qc]);
}

// Used on the board page: join the project's room and refresh on changes
export function useProjectRoom(workspaceId: string, projectId: string) {
  const qc = useQueryClient();
  useEffect(() => {
    const socket = connectSocket();
    // Rooms are lost on reconnect, so join again every time we connect
    const join = () => socket.emit("project:join", { workspaceId, projectId });

    const onTask = () => {
      void qc.invalidateQueries({ queryKey: ["tasks", projectId] });
      void qc.invalidateQueries({ queryKey: ["activity", workspaceId] });
    };
    const onComment = (e: { taskId: string }) => {
      void qc.invalidateQueries({ queryKey: ["comments", e.taskId] });
      void qc.invalidateQueries({ queryKey: ["activity", workspaceId] });
    };

    socket.on("connect", join);
    if (socket.connected) join();
    socket.on("task:changed", onTask);
    socket.on("comment:changed", onComment);

    return () => {
      socket.off("connect", join);
      socket.off("task:changed", onTask);
      socket.off("comment:changed", onComment);
      if (socket.connected) socket.emit("project:leave", projectId);
    };
  }, [workspaceId, projectId, qc]);
}