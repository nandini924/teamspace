import Redis from "ioredis";
import { env } from "../config/env";

export const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 1,
  enableOfflineQueue: true, // was false
});
redis.on("error", (e) => console.error("Redis error:", e.message || e));