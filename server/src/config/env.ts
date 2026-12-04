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
});

export const env = schema.parse(process.env);