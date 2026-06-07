import type { NextApiRequest, NextApiResponse } from "next";
import { shareConversation, unshareConversation } from "@/lib/db";

/**
 * POST   /api/db/share   { id }  → enable sharing, returns { slug, url }
 * DELETE /api/db/share   { id }  → disable sharing
 *
 * Auth: requires a signed-in Clerk user (owner-only).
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

function originOf(req: NextApiRequest): string {
  const proto = (req.headers["x-forwarded-proto"] as string) || "http";
  const host  = req.headers.host;
  return `${proto}://${host}`;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const userId = await getUserId(req);
  if (!userId) return res.status(401).json({ error: "Not authenticated" });

  const { id } = req.body as { id?: string };
  if (!id) return res.status(400).json({ error: "id is required" });

  if (req.method === "POST") {
    try {
      const slug = await shareConversation(userId, id);
      return res.status(200).json({ slug, url: `${originOf(req)}/share/${slug}` });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return res.status(500).json({ error: msg });
    }
  }

  if (req.method === "DELETE") {
    try {
      await unshareConversation(userId, id);
      return res.status(200).json({ ok: true });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return res.status(500).json({ error: msg });
    }
  }

  res.status(405).end();
}
