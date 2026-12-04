import { redis } from "../lib/redis";

export async function cached<T>(key: string, ttlSeconds: number, loader: () => Promise<T>): Promise<T> {
  try {
    const hit = await redis.get(key);
    if (hit) {
      console.log("cache HIT ", key.slice(0, 60));
      return JSON.parse(hit) as T;
    }
  } catch {
    // Redis down: fall through to the database
  }
  console.log("cache MISS", key.slice(0, 60));
  const fresh = await loader();
  redis.set(key, JSON.stringify(fresh), "EX", ttlSeconds).catch(() => {});
  return fresh;
}

const versionKey = (projectId: string) => `tasks:v:${projectId}`;

export async function getTasksVersion(projectId: string): Promise<string> {
  try {
    return (await redis.get(versionKey(projectId))) ?? "0";
  } catch {
    return "0";
  }
}

export async function bumpTasksVersion(projectId: string) {
  try {
    await redis.incr(versionKey(projectId));
  } catch {
    // TTL will expire stale entries anyway
  }
}