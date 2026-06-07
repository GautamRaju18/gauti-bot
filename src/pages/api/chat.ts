import type { NextApiRequest, NextApiResponse } from "next";
import OpenAI from "openai";
import { groqClient } from "@/lib/clients/groq";
import { openRouterClient } from "@/lib/clients/openrouter";
import { MODELS } from "@/lib/models";

export const config = {
  api: { responseLimit: false },
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const {
    modelId,
    apiModelId: incomingApiModelId,
    provider: incomingProvider,
    messages,
    temperature = 0.7,
    customApiKey,
    customBaseUrl,
  } = req.body as {
    modelId: string;
    apiModelId?: string;
    provider?: string;
    messages: Array<{ role: "user" | "assistant" | "system"; content: string }>;
    temperature: number;
    customApiKey?: string;
    customBaseUrl?: string;
  };

  // Resolve client + final model string
  let client: OpenAI;
  let finalModelId: string;

  const builtIn = MODELS.find(m => m.id === modelId);

  if (builtIn) {
    client       = builtIn.provider === "groq" ? groqClient : openRouterClient;
    finalModelId = builtIn.apiModelId;
  } else if (incomingProvider === "custom") {
    if (!customApiKey || !customBaseUrl) {
      return res.status(400).json({ error: "Custom model requires customApiKey and customBaseUrl" });
    }
    client       = new OpenAI({ apiKey: customApiKey, baseURL: customBaseUrl });
    finalModelId = incomingApiModelId || modelId;
  } else if (incomingProvider === "groq") {
    client       = groqClient;
    finalModelId = incomingApiModelId || modelId;
  } else {
    client       = openRouterClient;
    finalModelId = incomingApiModelId || modelId;
  }

  // Set streaming headers (headers are buffered until first res.write)
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("X-Accel-Buffering", "no");

  try {
    const stream = await client.chat.completions.create({
      model: finalModelId,
      messages,
      temperature: Math.max(0, Math.min(2, temperature)),
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || "";
      if (content) res.write(content);
    }
    res.end();
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[chat] ${modelId}:`, msg);

    // If nothing has been written yet, we can still send a JSON error response
    if (!res.writableEnded) {
      if (msg.includes("429") || msg.toLowerCase().includes("rate limit") || msg.toLowerCase().includes("too many")) {
        return res.status(429).json({
          error: "This model is currently overloaded or you've hit its rate limit. Try switching to a different model — Groq models tend to be more reliable on the free tier.",
        });
      }
      if (msg.includes("404") || msg.toLowerCase().includes("no endpoints")) {
        return res.status(404).json({
          error: `Model not available: "${finalModelId}". It may have been removed or renamed. Try a different model.`,
        });
      }
      if (msg.includes("401") || msg.toLowerCase().includes("unauthorized") || msg.toLowerCase().includes("api key")) {
        return res.status(401).json({
          error: "API key error. Check that your GROQ_API_KEY / OPENROUTER_API_KEY in .env.local is correct.",
        });
      }
      return res.status(500).json({ error: msg || "Something went wrong" });
    }
  }
}
