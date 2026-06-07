// src/lib/clients/qwen.ts
import OpenAI from "openai";

if (!process.env.QWEN_API_KEY) {
  throw new Error("Missing QWEN_API_KEY in .env.local");
}
const QWEN_BASE_URL =
  process.env.QWEN_BASE_URL || "https://modelstudio.cn-hangzhou.aliyuncs.com/api";

export const qwen = new OpenAI({
  apiKey: process.env.QWEN_API_KEY,
  baseURL: QWEN_BASE_URL,
});
export const qwenModel = "qwen-max-32k";
