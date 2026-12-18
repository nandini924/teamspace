import { z } from "zod";

export const pingSchema = z.object({
  prompt: z.string().trim().min(1).max(500),
});
export const subtasksInput = z.object({
  title: z.string().trim().max(200).optional(),
  description: z.string().trim().min(10).max(4000),
  count: z.coerce.number().int().min(2).max(10).default(5),
});

// What we EXPECT back from the model. Anything that doesn't fit is rejected.
export const subtasksOutput = z.object({
  subtasks: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(200),
        description: z.string().trim().max(1000).nullish(),
        // a wrong priority is harmless, so default it instead of failing the whole answer
        priority: z.enum(["LOW", "MEDIUM", "HIGH"]).catch("MEDIUM"),
      })
    )
    .min(1)
    .max(20),
});