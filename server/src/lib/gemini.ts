import { GoogleGenAI } from "@google/genai";
import { env } from "../config/env";
import { HttpError } from "../utils/httpError";

let client: GoogleGenAI | null = null;

// Created on first use, so the server starts fine even without a key
export function getGemini(): GoogleGenAI {
  if (!env.GEMINI_API_KEY) throw new HttpError(503, "AI features are not configured");
  client ??= new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  return client;
}