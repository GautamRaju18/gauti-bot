"use client";
/**
 * Inner Clerk auth UI — dynamically imported by authButton.tsx.
 * Uses useUser() hook (available in Clerk v7+) to branch between
 * signed-in (show avatar) and signed-out (show Sign In button) states.
 */
import { UserButton, SignInButton, useUser } from "@clerk/nextjs";

export default function ClerkAuth() {
  const { isSignedIn, isLoaded } = useUser();

  if (!isLoaded) return null;

  if (isSignedIn) {
    return (
      <UserButton
        appearance={{ elements: { avatarBox: "w-6 h-6" } }}
      />
    );
  }

  return (
    <SignInButton mode="modal">
      <button
        className="text-[11px] px-2.5 py-1 rounded-lg font-medium text-white transition-colors"
        style={{ backgroundColor: "var(--c-accent)" }}
        onMouseEnter={e =>
          (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-accent-h)"
        }
        onMouseLeave={e =>
          (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-accent)"
        }
      >
        Sign in
      </button>
    </SignInButton>
  );
}
