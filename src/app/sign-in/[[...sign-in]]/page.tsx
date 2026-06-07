import { redirect } from "next/navigation";
import { SignIn } from "@clerk/nextjs";

/**
 * Sign-in page powered by Clerk.
 * Only active when NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY is set in .env.local.
 */
export default function SignInPage() {
  // Guard: redirect to home if Clerk is not yet configured
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    redirect("/");
  }

  return (
    <div
      className="flex min-h-screen items-center justify-center"
      style={{ backgroundColor: "var(--c-bg)" }}
    >
      <SignIn />
    </div>
  );
}
