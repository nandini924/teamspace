import "dotenv/config";
import process from "process";
import { z } from "zod";

const schema = z.object({
  PORT: z.coerce.number().default(4000),
  NODE_ENV: z.string().default("development"),
  DATABASE_URL: z.string(),
  JWT_ACCESS_SECRET: z.string().min(16),
  JWT_REFRESH_SECRET: z.string().min(16),
  CLIENT_URL: z.string().default("http://localhost:5173"),
  MONGO_URL: z.string().default("mongodb://localhost:27017/teamspace"),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  GEMINI_API_KEY: z.string().min(1),
  GEMINI_MODEL: z.string().default("gemini-3.8-flash"),
  AI_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),

  AI_DAILY_TOKEN_LIMIT: z.coerce.number().int().positive().default(200000),
});

export const env = schema.parse(process.env);