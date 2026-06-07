import type { NextApiRequest, NextApiResponse } from "next";
import { getSharedConversation } from "@/lib/db";

/**
 * GET /api/share/:slug → public, read-only conversation lookup. No auth.
 * Returns 404 if the slug doesn't exist or sharing has been turned off.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") return res.status(405).end();

  const { slug } = req.query as { slug?: string };
  if (!slug) return res.status(400).json({ error: "slug is required" });

  try {
    const shared = await getSharedConversation(slug);
    if (!shared) return res.status(404).json({ error: "This shared chat doesn't exist or is no longer public." });
    return res.status(200).json({ conversation: shared });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return res.status(500).json({ error: msg });
  }
}
