"use client";
import dynamic from "next/dynamic";

/**
 * Renders Clerk's auth UI only when NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY is set.
 * Falls back to null (invisible) when Clerk is not configured.
 * Uses dynamic import with ssr: false to avoid Clerk crashing without a provider.
 */

const ClerkAuth = dynamic(
  () => import("./clerkAuth").catch(() => () => null),
  { ssr: false }
);

export function AuthButton() {
  // NEXT_PUBLIC_ vars are inlined at build time — safe to check client-side
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) return null;
  return <ClerkAuth />;
}
