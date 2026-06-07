"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Sparkles, AlertCircle, ExternalLink, User } from "lucide-react";
import { BotContent } from "@/components/messageBubble";
import { getModel } from "@/lib/models";

interface SharedMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  isError?: boolean;
  timestamp: number;
}

interface SharedConversation {
  title: string;
  modelId: string;
  messages: SharedMessage[];
  sharedAt: string;
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" });
  } catch {
    return "";
  }
}

/** Read-only message bubble — no edit/regenerate/copy actions, just rendering */
function ReadOnlyBubble({ message }: { message: SharedMessage }) {
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="flex justify-end items-end gap-3">
        <div
          className="max-w-[80%] px-4 py-2.5 rounded-2xl rounded-br-sm text-sm leading-relaxed whitespace-pre-wrap"
          style={{ backgroundColor: "var(--c-user-bg)", color: "var(--c-user-text)" }}
        >
          {message.content}
        </div>
        <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: "var(--c-surface)" }}>
          <User className="w-3.5 h-3.5" style={{ color: "var(--c-muted)" }} />
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3">
      <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5" style={{ backgroundColor: "var(--c-surface)" }}>
        <Sparkles className="w-3.5 h-3.5" style={{ color: "var(--c-accent)" }} />
      </div>
      <div
        className={`max-w-[85%] px-4 py-2.5 rounded-2xl rounded-bl-sm text-sm border ${message.isError ? "bg-red-950/30 border-red-900/50 text-red-300" : ""}`}
        style={message.isError ? {} : { backgroundColor: "var(--c-bot-bg)", borderColor: "var(--c-bot-border)", color: "var(--c-text)" }}
      >
        {message.isError ? message.content : <BotContent content={message.content} />}
      </div>
    </div>
  );
}

export default function SharedConversationPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ?? "";
  const [data,    setData]    = useState<SharedConversation | null>(null);
  const [error,   setError]   = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`/api/share/${slug}`)
      .then(async r => {
        const json = await r.json() as { conversation?: SharedConversation; error?: string };
        if (cancelled) return;
        if (!r.ok || !json.conversation) {
          setError(json.error || "This shared chat doesn't exist or is no longer public.");
        } else {
          setData(json.conversation);
        }
      })
      .catch(() => { if (!cancelled) setError("Failed to load this shared conversation."); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [slug]);

  const model = data ? getModel(data.modelId) : undefined;

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--c-bg)" }}>
      {/* Banner */}
      <div className="border-b px-4 py-3 flex items-center justify-between" style={{ borderColor: "var(--c-border)" }}>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ backgroundColor: "var(--c-accent)" }}>
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="font-semibold tracking-tight text-sm" style={{ color: "var(--c-text)" }}>GautiBot</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded font-medium" style={{ backgroundColor: "var(--c-surface)", color: "var(--c-muted)" }}>
            Shared conversation · read-only
          </span>
        </div>
        <Link
          href="/"
          className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium text-white transition-colors"
          style={{ backgroundColor: "var(--c-accent)" }}
        >
          Try GautiBot <ExternalLink className="w-3 h-3" />
        </Link>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        {loading && (
          <div className="h-full flex items-center justify-center">
            <div className="flex gap-1.5 items-center">
              <span className="w-2 h-2 rounded-full animate-bounce [animation-delay:0ms]"   style={{ backgroundColor: "var(--c-muted)" }} />
              <span className="w-2 h-2 rounded-full animate-bounce [animation-delay:150ms]" style={{ backgroundColor: "var(--c-muted)" }} />
              <span className="w-2 h-2 rounded-full animate-bounce [animation-delay:300ms]" style={{ backgroundColor: "var(--c-muted)" }} />
            </div>
          </div>
        )}

        {!loading && error && (
          <div className="h-full flex flex-col items-center justify-center gap-3 text-center px-4">
            <AlertCircle className="w-8 h-8" style={{ color: "var(--c-muted)" }} />
            <p className="text-sm font-medium" style={{ color: "var(--c-text)" }}>{error}</p>
            <Link href="/" className="text-xs underline underline-offset-2" style={{ color: "var(--c-accent)" }}>
              Go to GautiBot
            </Link>
          </div>
        )}

        {!loading && data && (
          <div className="max-w-3xl mx-auto flex flex-col gap-4">
            {/* Title + meta */}
            <div className="pb-4 mb-2 border-b" style={{ borderColor: "var(--c-border)" }}>
              <h1 className="text-xl font-semibold" style={{ color: "var(--c-text)" }}>{data.title}</h1>
              <p className="text-xs mt-1" style={{ color: "var(--c-muted)" }}>
                {model?.displayName ?? data.modelId}
                {data.sharedAt && <> · shared {formatDate(data.sharedAt)}</>}
              </p>
            </div>

            {data.messages.map(msg => <ReadOnlyBubble key={msg.id} message={msg} />)}
          </div>
        )}
      </div>
    </div>
  );
}
