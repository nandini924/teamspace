import Redis from "ioredis";
import { env } from "../config/env";

// enableOfflineQueue: false makes commands fail fast when Redis is down
// instead of hanging, so the app falls back to the database
export const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 1,
  enableOfflineQueue: false,
});
redis.on("error", (e) => console.error("Redis error:", e.message));