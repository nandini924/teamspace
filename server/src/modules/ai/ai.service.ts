import { env } from "../../config/env";
import { getGemini } from "../../lib/gemini";
import { prisma } from "../../lib/prisma";
import { HttpError } from "../../utils/httpError";

const DAY_MS = 24 * 60 * 60 * 1000;

// Turns any provider failure into a clean HttpError.
// The real details go to YOUR log, never to the client.
function toHttpError(err: unknown): HttpError {
  if (err instanceof HttpError) return err;
  const e = err as { name?: string; status?: number; message?: string };

  if (e?.name === "TimeoutError" || e?.name === "AbortError") {
    return new HttpError(504, "The AI took too long to answer. Please try again.");
  }
  if (e?.status === 429) {
    return new HttpError(503, "The AI service is busy. Please try again in a moment.");
  }
  console.error("Gemini error:", e?.status, e?.message ?? err);
  return new HttpError(502, "The AI service had a problem. Please try again later.");
}

async function tokensUsedLast24h(userId: string): Promise<number> {
  const agg = await prisma.aiUsage.aggregate({
    where: { userId, createdAt: { gte: new Date(Date.now() - DAY_MS) } },
    _sum: { inputTokens: true, outputTokens: true },
  });
  return (agg._sum.inputTokens ?? 0) + (agg._sum.outputTokens ?? 0);
}

async function assertWithinBudget(userId: string) {
  if ((await tokensUsedLast24h(userId)) >= env.AI_DAILY_TOKEN_LIMIT) {
    throw new HttpError(429, "Daily AI limit reached. Please try again tomorrow.");
  }
}

// A logging failure must never fail the user's request
async function recordUsage(entry: {
  userId: string;
  workspaceId: string;
  feature: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
}) {
  try {
    await prisma.aiUsage.create({ data: entry });
  } catch (err) {
    console.error("failed to record AI usage:", err);
  }
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface CompleteInput {
  userId: string;
  workspaceId: string;
  feature: string; // "ping", "summary", "subtasks"... used for usage reports
  system: string;
  messages: ChatMessage[];
  maxTokens?: number;
  model?: string;
}

// The ONE function every AI feature will call
export async function complete(input: CompleteInput) {
  await assertWithinBudget(input.userId);
  const model = input.model ?? env.GEMINI_MODEL;

  try {
    const res = await getGemini().models.generateContent({
      model,
      // Gemini calls the assistant role "model"
      contents: input.messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      })),
      config: {
        systemInstruction: input.system,
        maxOutputTokens: input.maxTokens ?? 1024,
        abortSignal: AbortSignal.timeout(env.AI_TIMEOUT_MS),
      },
    });

    const usage = res.usageMetadata;
    const inputTokens = usage?.promptTokenCount ?? 0;
    // "Thinking" tokens are billed as output, so count them too
    const outputTokens = (usage?.candidatesTokenCount ?? 0) + (usage?.thoughtsTokenCount ?? 0);

    // Record first: even a blocked or empty answer can cost tokens
    await recordUsage({
      userId: input.userId,
      workspaceId: input.workspaceId,
      feature: input.feature,
      model,
      inputTokens,
      outputTokens,
    });

    const text = res.text ?? "";
    if (!text) {
      throw new HttpError(422, "The AI could not produce an answer for that request.");
    }
    return { text, inputTokens, outputTokens };
  } catch (err) {
    throw toHttpError(err);
  }
}

export async function getUsage(userId: string) {
  const used = await tokensUsedLast24h(userId);
  return {
    used,
    limit: env.AI_DAILY_TOKEN_LIMIT,
    remaining: Math.max(0, env.AI_DAILY_TOKEN_LIMIT - used),
  };
}