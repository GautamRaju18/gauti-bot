/**
 * Database helper functions for GautiBot.
 * All functions run server-side via the Supabase service role client.
 * Import only from Next.js API routes (src/pages/api/).
 */
import { createServerSupabase } from "./supabase";
import type { Conversation } from "@/context/chatContext";

// ── Conversations ─────────────────────────────────────────────────────────────

export async function listConversations(userId: string): Promise<Conversation[]> {
  const sb = createServerSupabase();
  const { data, error } = await sb
    .from("conversations")
    .select("id, title, model_id, messages, share_slug, is_shared")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(100);

  if (error) throw error;
  return (data ?? []).map(row => ({
    id: row.id as string,
    title: row.title as string,
    modelId: row.model_id as string,
    messages: (row.messages as Conversation["messages"]) ?? [],
    shareSlug: (row.share_slug as string | null) ?? undefined,
    isShared: (row.is_shared as boolean | null) ?? false,
  }));
}

export async function upsertConversation(
  userId: string,
  conv: Conversation
): Promise<void> {
  const sb = createServerSupabase();
  const { error } = await sb.from("conversations").upsert(
    {
      id: conv.id,
      user_id: userId,
      title: conv.title,
      model_id: conv.modelId,
      messages: conv.messages,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );
  if (error) throw error;
}

export async function deleteConversation(
  userId: string,
  convId: string
): Promise<void> {
  const sb = createServerSupabase();
  const { error } = await sb
    .from("conversations")
    .delete()
    .eq("id", convId)
    .eq("user_id", userId);
  if (error) throw error;
}

// ── Sharing ───────────────────────────────────────────────────────────────────

/** Generate a short, URL-safe random slug (12 chars, base36). */
function generateSlug(): string {
  const bytes = new Uint8Array(9);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => b.toString(36).padStart(2, "0")).join("").slice(0, 12);
}

/**
 * Enable sharing for a conversation owned by `userId`.
 * Reuses an existing slug if already shared, otherwise mints a new one.
 * Returns the public slug.
 */
export async function shareConversation(userId: string, convId: string): Promise<string> {
  const sb = createServerSupabase();

  const { data: existing, error: fetchErr } = await sb
    .from("conversations")
    .select("share_slug, is_shared")
    .eq("id", convId)
    .eq("user_id", userId)
    .single();
  if (fetchErr) throw fetchErr;
  if (!existing) throw new Error("Conversation not found");

  const slug = (existing.share_slug as string | null) ?? generateSlug();

  const { error } = await sb
    .from("conversations")
    .update({ share_slug: slug, is_shared: true })
    .eq("id", convId)
    .eq("user_id", userId);
  if (error) throw error;

  return slug;
}

/** Disable sharing for a conversation (slug is kept so re-sharing reuses it). */
export async function unshareConversation(userId: string, convId: string): Promise<void> {
  const sb = createServerSupabase();
  const { error } = await sb
    .from("conversations")
    .update({ is_shared: false })
    .eq("id", convId)
    .eq("user_id", userId);
  if (error) throw error;
}

export interface SharedConversation {
  title: string;
  modelId: string;
  messages: Conversation["messages"];
  sharedAt: string;
}

/** Public lookup — no auth. Returns null if the slug doesn't exist or sharing is off. */
export async function getSharedConversation(slug: string): Promise<SharedConversation | null> {
  const sb = createServerSupabase();
  const { data, error } = await sb
    .from("conversations")
    .select("title, model_id, messages, updated_at")
    .eq("share_slug", slug)
    .eq("is_shared", true)
    .single();

  if (error || !data) return null;
  return {
    title:    data.title as string,
    modelId:  data.model_id as string,
    messages: (data.messages as Conversation["messages"]) ?? [],
    sharedAt: data.updated_at as string,
  };
}

// ── Prompt library ────────────────────────────────────────────────────────────

export async function listDbPrompts(userId: string) {
  const sb = createServerSupabase();
  const { data, error } = await sb
    .from("prompts")
    .select("id, title, content, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function saveDbPrompt(
  userId: string,
  title: string,
  content: string
) {
  const sb = createServerSupabase();
  const { data, error } = await sb
    .from("prompts")
    .insert({ user_id: userId, title, content })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteDbPrompt(userId: string, promptId: string) {
  const sb = createServerSupabase();
  const { error } = await sb
    .from("prompts")
    .delete()
    .eq("id", promptId)
    .eq("user_id", userId);
  if (error) throw error;
}
