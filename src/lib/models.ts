export type Provider = "groq" | "openrouter" | "custom";

export interface ModelConfig {
  id: string;
  displayName: string;
  provider: Provider;
  apiModelId: string;
  description: string;
  badge?: "Fast" | "Reasoning" | "Popular" | "New";
  contextLength?: number;        // in tokens
  customApiKey?: string;         // only for provider: "custom"
  customBaseUrl?: string;        // only for provider: "custom"
}

export const MODELS: ModelConfig[] = [
  // ── Groq — free tier (fast hosted inference) ──────────────────────────────
  {
    id: "llama-3.3-70b",
    displayName: "Llama 3.3 70B",
    provider: "groq",
    apiModelId: "llama-3.3-70b-versatile",
    description: "Meta's flagship 70B — best all-rounder on Groq",
    badge: "Popular",
    contextLength: 131072,
  },
  {
    id: "llama-3.1-8b",
    displayName: "Llama 3.1 8B",
    provider: "groq",
    apiModelId: "llama-3.1-8b-instant",
    description: "Lightweight & blazing fast — great for quick answers",
    badge: "Fast",
    contextLength: 131072,
  },
  {
    id: "llama-4-scout-groq",
    displayName: "Llama 4 Scout 17B",
    provider: "groq",
    apiModelId: "meta-llama/llama-4-scout-17b-16e-instruct",
    description: "Meta's Llama 4 Scout — multimodal-ready, free on Groq",
    badge: "New",
    contextLength: 131072,
  },
  {
    id: "qwen3-32b",
    displayName: "Qwen 3 32B",
    provider: "groq",
    apiModelId: "qwen/qwen3-32b",
    description: "Alibaba's 32B — strong at reasoning & code",
    contextLength: 131072,
  },
  {
    id: "gpt-oss-120b",
    displayName: "GPT OSS 120B",
    provider: "groq",
    apiModelId: "openai/gpt-oss-120b",
    description: "OpenAI's open 117B MoE reasoning model — free on Groq",
    badge: "Reasoning",
    contextLength: 131072,
  },
  {
    id: "gpt-oss-20b",
    displayName: "GPT OSS 20B",
    provider: "groq",
    apiModelId: "openai/gpt-oss-20b",
    description: "OpenAI's open 21B — ultra-fast responses on Groq",
    badge: "Fast",
    contextLength: 131072,
  },
  // ── OpenRouter — free tier (:free models) ─────────────────────────────────
  {
    id: "kimi-k2",
    displayName: "Kimi K2.6",
    provider: "openrouter",
    apiModelId: "moonshotai/kimi-k2.6:free",
    description: "Moonshot AI's multimodal model — 262K context",
    badge: "New",
    contextLength: 262144,
  },
  {
    id: "laguna-m1",
    displayName: "Laguna M.1",
    provider: "openrouter",
    apiModelId: "poolside/laguna-m.1:free",
    description: "Poolside's coding agent model — 262K context",
    contextLength: 262144,
  },
  {
    id: "glm-4.5-air",
    displayName: "GLM 4.5 Air",
    provider: "openrouter",
    apiModelId: "z-ai/glm-4.5-air:free",
    description: "Z.ai's efficient reasoning model — fast & reliable on the free tier",
    badge: "Reasoning",
    contextLength: 131072,
  },
  {
    id: "nemotron-super-120b",
    displayName: "Nemotron Super 120B",
    provider: "openrouter",
    apiModelId: "nvidia/nemotron-3-super-120b-a12b:free",
    description: "NVIDIA's 120B hybrid MoE reasoning model — 1M context",
    badge: "Reasoning",
    contextLength: 1000000,
  },
  {
    id: "gemma-4-31b",
    displayName: "Gemma 4 31B",
    provider: "openrouter",
    apiModelId: "google/gemma-4-31b-it:free",
    description: "Google DeepMind's latest Gemma 4 — 262K context",
    badge: "New",
    contextLength: 262144,
  },
  {
    id: "hermes-3-405b",
    displayName: "Hermes 3 405B",
    provider: "openrouter",
    apiModelId: "nousresearch/hermes-3-llama-3.1-405b:free",
    description: "NousResearch's 405B generalist — strong at instruction following",
    contextLength: 131072,
  },
];

export const DEFAULT_MODEL_ID = "llama-3.3-70b";

export function getModel(id: string, custom: ModelConfig[] = []): ModelConfig | undefined {
  return [...MODELS, ...custom].find(m => m.id === id);
}
