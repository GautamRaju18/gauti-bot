// src/lib/clients/llama.ts
import OpenAI from "openai";

if (!process.env.LLAMA_API_KEY) {
  throw new Error("Missing LLAMA_API_KEY in .env.local");
}
if (!process.env.LLAMA_SERVER_URL) {
  throw new Error("Missing LLAMA_SERVER_URL in .env.local");
}
if (!process.env.LLAMA_MODEL_NAME) {
  throw new Error("Missing LLAMA_MODEL_NAME in .env.local");
}

export const llama = new OpenAI({
  apiKey: process.env.LLAMA_API_KEY,
  baseURL: process.env.LLAMA_SERVER_URL,
});
export const llamaModel = process.env.LLAMA_MODEL_NAME;

console.log("LLAMA_SERVER_URL:", process.env.LLAMA_SERVER_URL);
