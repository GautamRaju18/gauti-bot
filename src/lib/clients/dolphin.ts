// src/lib/clients/dolphin.ts
import OpenAI from "openai";

// Check for required environment variables
if (!process.env.OPENROUTER_API_KEY) {
  throw new Error("Missing OPENROUTER_API_KEY in .env.local");
}

if (!process.env.DOLPHIN_MODEL_NAME) {
  throw new Error("Missing DOLPHIN_MODEL_NAME in .env.local");
}

// Create OpenAI client configured for OpenRouter
export const dolphin = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1",
});

// Export the model name from environment
export const dolphinModel = process.env.DOLPHIN_MODEL_NAME;
 