// src/lib/clients/deepseek.ts
import OpenAI from "openai";

// 1. Guard against missing key
if (!process.env.DEEPSEEK_API_KEY) {
  throw new Error("Missing DEEPSEEK_API_KEY in .env.local");
}

// 2. (Optional) override DeepSeek base URL
const DEEPSEEK_BASE_URL =
  process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com/v1";

// 3. Export client + default model name
export const deepseek = new OpenAI({
  apiKey: process.env.DEEPSEEK_API_KEY,
  baseURL: DEEPSEEK_BASE_URL,
});
export const deepseekModel = "deepseek-chat";
