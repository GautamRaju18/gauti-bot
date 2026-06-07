import type { NextApiRequest, NextApiResponse } from "next";

/**
 * GET /api/search?q=<query>
 * Searches the web via Tavily and returns top results + optional answer.
 * Requires TAVILY_API_KEY in .env.local (free at https://tavily.com)
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const query = ((req.query.q as string) || (req.body?.query as string) || "").trim();
  if (!query) return res.status(400).json({ error: "Query is required" });

  const key = process.env.TAVILY_API_KEY;
  if (!key) {
    return res.status(503).json({
      error:
        "Web search not configured. Add TAVILY_API_KEY to .env.local — free API key at https://tavily.com",
    });
  }

  try {
    const response = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: key,
        query,
        max_results: 4,
        include_answer: true,
        search_depth: "basic",
      }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({})) as Record<string, unknown>;
      const msg = (err?.error as { message?: string } | undefined)?.message || "Search failed";
      return res.status(response.status).json({ error: msg });
    }

    const data = await response.json() as {
      answer?: string;
      results?: Array<{ title: string; url: string; content: string }>;
    };

    return res.status(200).json({
      answer: data.answer ?? null,
      results: (data.results ?? []).map(r => ({
        title: r.title,
        url: r.url,
        content: (r.content ?? "").slice(0, 500),
      })),
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return res.status(500).json({ error: msg });
  }
}
