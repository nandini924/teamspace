import { io, type Socket } from "socket.io-client";
import { getAccessToken, refreshAccessToken } from "./api";

const url = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

let socket: Socket | null = null;
let retries = 0;

export function connectSocket(): Socket {
  if (socket) return socket;

  socket = io(url, {
    withCredentials: true,
    autoConnect: false,
    // a function, so every (re)connect sends the CURRENT token
    auth: (cb) => cb({ token: getAccessToken() }),
  });

  socket.on("connect", () => {
    retries = 0;
  });

  // A rejected token does not auto-retry, so refresh it and connect again (max 2 tries)
  socket.on("connect_error", async (err) => {
    if (err.message !== "unauthorized" || retries >= 2) return;
    retries += 1;
    try {
      await refreshAccessToken();
      socket?.connect();
    } catch {
      // the user was logged out; nothing to do
    }
  });

  socket.connect();
  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
  retries = 0;
}