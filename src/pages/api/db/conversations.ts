import type { NextApiRequest, NextApiResponse } from "next";
import { listConversations, upsertConversation, deleteConversation } from "@/lib/db";

/**
 * GET  /api/db/conversations          → list user's conversations
 * POST /api/db/conversations          → create/update a conversation
 * DELETE /api/db/conversations        → delete one conversation { id }
 *
 * Auth: reads Clerk session from request cookies when NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY is set.
 */
async function getUserId(req: NextApiRequest): Promise<string | null> {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) return null;
  try {
    const { getAuth } = await import("@clerk/nextjs/server");
    return getAuth(req).userId ?? null;
  } catch {
    return null;
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const userId = await getUserId(req);
  if (!userId) return res.status(401).json({ error: "Not authenticated" });

  if (req.method === "GET") {
    try {
      const conversations = await listConversations(userId);
      return res.status(200).json({ conversations });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return res.status(500).json({ error: msg });
    }
  }

  if (req.method === "POST") {
    const { conversation } = req.body;
    if (!conversation) return res.status(400).json({ error: "conversation is required" });
    try {
      await upsertConversation(userId, conversation);
      return res.status(200).json({ ok: true });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return res.status(500).json({ error: msg });
    }
  }

  if (req.method === "DELETE") {
    const { id } = req.body as { id: string };
    if (!id) return res.status(400).json({ error: "id is required" });
    try {
      await deleteConversation(userId, id);
      return res.status(200).json({ ok: true });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return res.status(500).json({ error: msg });
    }
  }

  res.status(405).end();
}
