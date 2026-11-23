import { z } from "zod";

export const commentSchema = z.object({ body: z.string().trim().min(1).max(2000) });

export const listCommentsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});