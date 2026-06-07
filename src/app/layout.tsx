import "./globals.css";
import Script from "next/script";
import { ClerkProvider } from "@clerk/nextjs";
import { ThemeProvider } from "@/context/themeContext";
import { ChatProvider } from "@/context/chatContext";
import { Sidebar } from "@/components/sideBar";

export const metadata = {
  title: "GautiBot",
  description: "Your multi-LLM chatbot",
};

/** Get authenticated user ID from Clerk (server-side). Returns null if not signed in. */
async function getServerUserId(): Promise<string | null> {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) return null;
  try {
    const { auth } = await import("@clerk/nextjs/server");
    const { userId } = await auth();
    return userId ?? null;
  } catch {
    return null;
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const isClerkConfigured = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const userId = await getServerUserId();

  const body = (
    <html lang="en" suppressHydrationWarning>
      <body
        className="flex h-screen overflow-hidden"
        style={{ backgroundColor: "var(--c-bg)", color: "var(--c-text)" }}
      >
        {/* Apply saved theme before React hydrates to prevent flash */}
        <Script id="theme-init" strategy="beforeInteractive">{`
          try {
            var t = localStorage.getItem('gb-theme');
            if (t) document.documentElement.setAttribute('data-theme', t);
          } catch(e) {}
        `}</Script>
        <ThemeProvider>
          <ChatProvider initialUserId={userId}>
            <Sidebar />
            <main className="flex-1 flex flex-col min-w-0">
              {children}
            </main>
          </ChatProvider>
        </ThemeProvider>
      </body>
    </html>
  );

  // ClerkProvider is imported statically (package always installed after npm install).
  // Only render it when credentials are actually set.
  return isClerkConfigured ? <ClerkProvider>{body}</ClerkProvider> : body;
}
