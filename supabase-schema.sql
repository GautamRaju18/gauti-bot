-- ============================================================
-- GautiBot — Supabase Schema
-- Paste this into: Supabase Dashboard → SQL Editor → Run
-- ============================================================

-- Conversations (stores full message history as JSONB)
create table if not exists public.conversations (
  id          uuid        primary key,           -- matches in-app crypto.randomUUID()
  user_id     text        not null,              -- Clerk userId (e.g. "user_abc123")
  title       text        not null default 'New Chat',
  model_id    text        not null,
  messages    jsonb       not null default '[]'::jsonb,
  share_slug  text        unique,                -- public share link slug (null = not shared)
  is_shared   boolean     not null default false,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

create index if not exists idx_conversations_user_id    on conversations(user_id);
create index if not exists idx_conversations_updated_at on conversations(updated_at desc);
create index if not exists idx_conversations_share_slug on conversations(share_slug) where share_slug is not null;

-- Run this if the table already existed before share-link support was added:
-- alter table public.conversations add column if not exists share_slug text unique;
-- alter table public.conversations add column if not exists is_shared boolean not null default false;
-- create index if not exists idx_conversations_share_slug on conversations(share_slug) where share_slug is not null;

-- Prompt library
create table if not exists public.prompts (
  id         uuid        primary key default gen_random_uuid(),
  user_id    text        not null,
  title      text        not null,
  content    text        not null,
  created_at timestamptz default now()
);

create index if not exists idx_prompts_user_id on prompts(user_id);

-- ── Row Level Security ─────────────────────────────────────────────────────
-- We use the Supabase SERVICE ROLE key (server-side only) for all queries,
-- so RLS is just an extra defence against any client-side leaks.

alter table conversations enable row level security;
alter table prompts        enable row level security;

-- Service role bypasses RLS automatically.
-- These policies block everything for anon/authenticated client keys:
do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'conversations' and policyname = 'block_client_access'
  ) then
    create policy block_client_access on conversations using (false);
  end if;

  if not exists (
    select 1 from pg_policies
    where tablename = 'prompts' and policyname = 'block_client_access'
  ) then
    create policy block_client_access on prompts using (false);
  end if;
end $$;
