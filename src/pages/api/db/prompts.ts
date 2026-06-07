import type { NextApiRequest, NextApiResponse } from "next";
import { listDbPrompts, saveDbPrompt, deleteDbPrompt } from "@/lib/db";

/**
 * GET    /api/db/prompts         → list user's saved prompts
 * POST   /api/db/prompts         → save a prompt { title, content }
 * DELETE /api/db/prompts         → delete a prompt { id }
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
    const prompts = await listDbPrompts(userId).catch(() => []);
    return res.status(200).json({ prompts });
  }

  if (req.method === "POST") {
    const { title, content } = req.body as { title: string; content: string };
    if (!content) return res.status(400).json({ error: "content is required" });
    const prompt = await saveDbPrompt(userId, title || content.slice(0, 50), content);
    return res.status(200).json({ prompt });
  }

  if (req.method === "DELETE") {
    const { id } = req.body as { id: string };
    if (!id) return res.status(400).json({ error: "id is required" });
    await deleteDbPrompt(userId, id).catch(() => {});
    return res.status(200).json({ ok: true });
  }

  res.status(405).end();
}
