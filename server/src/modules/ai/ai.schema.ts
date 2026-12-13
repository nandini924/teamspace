import { z } from "zod";

export const pingSchema = z.object({
  prompt: z.string().trim().min(1).max(500),
});