"use client";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { User, Sparkles } from "lucide-react";
import { CompareEntry } from "@/context/chatContext";
import { ModelConfig } from "@/lib/models";

function MdContent({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        h1: ({ children }) => <h1 className="text-lg font-bold mt-3 mb-1 first:mt-0">{children}</h1>,
        h2: ({ children }) => <h2 className="text-base font-semibold mt-3 mb-1 first:mt-0">{children}</h2>,
        h3: ({ children }) => <h3 className="text-sm font-semibold mt-2 mb-0.5 first:mt-0">{children}</h3>,
        p:  ({ children }) => <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>,
        ul: ({ children }) => <ul className="list-disc list-outside pl-4 mb-2 space-y-0.5">{children}</ul>,
        ol: ({ children }) => <ol className="list-decimal list-outside pl-4 mb-2 space-y-0.5">{children}</ol>,
        li: ({ children }) => <li className="leading-relaxed">{children}</li>,
        strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
        em: ({ children }) => <em className="italic">{children}</em>,
        code: ({ children, className }) => {
          const isBlock = className?.startsWith("language-");
          if (isBlock) return (
            <code className="block overflow-x-auto rounded px-3 py-2 text-xs font-mono my-1.5"
              style={{ backgroundColor: "var(--c-input-bg)", border: "1px solid var(--c-border)" }}>
              {children}
            </code>
          );
          return (
            <code className="px-1 py-0.5 rounded text-xs font-mono"
              style={{ backgroundColor: "var(--c-input-bg)", color: "var(--c-accent)", border: "1px solid var(--c-border)" }}>
              {children}
            </code>
          );
        },
        pre: ({ children }) => (
          <pre className="my-1.5 overflow-x-auto rounded"
            style={{ backgroundColor: "var(--c-input-bg)", border: "1px solid var(--c-border)" }}>
            {children}
          </pre>
        ),
        a: ({ href, children }) => (
          <a href={href} target="_blank" rel="noopener noreferrer"
            className="underline underline-offset-2" style={{ color: "var(--c-accent)" }}>
            {children}
          </a>
        ),
        blockquote: ({ children }) => (
          <blockquote className="border-l-4 pl-3 my-2 italic"
            style={{ borderColor: "var(--c-accent)", color: "var(--c-muted)" }}>
            {children}
          </blockquote>
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  );
}

interface Props {
  entries: CompareEntry[];
  modelA: ModelConfig | undefined;
  modelB: ModelConfig | undefined;
}

function TypingDots() {
  return (
    <div className="flex gap-1.5 items-center h-4">
      <span className="w-1.5 h-1.5 rounded-full animate-bounce [animation-delay:0ms]"   style={{ backgroundColor: "var(--c-muted)" }} />
      <span className="w-1.5 h-1.5 rounded-full animate-bounce [animation-delay:150ms]" style={{ backgroundColor: "var(--c-muted)" }} />
      <span className="w-1.5 h-1.5 rounded-full animate-bounce [animation-delay:300ms]" style={{ backgroundColor: "var(--c-muted)" }} />
    </div>
  );
}

export function CompareView({ entries, modelA, modelB }: Props) {
  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-2">
        <Sparkles className="w-8 h-8 opacity-20" style={{ color: "var(--c-muted)" }} />
        <p className="text-sm" style={{ color: "var(--c-muted)" }}>
          Send a message to compare responses side-by-side
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Column headers */}
      <div className="grid grid-cols-2 gap-3 sticky top-0 pb-2 z-10" style={{ backgroundColor: "var(--c-bg)" }}>
        {[modelA, modelB].map((m, i) => (
          <div
            key={i}
            className="flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium"
            style={{ backgroundColor: "var(--c-surface)", borderColor: "var(--c-border)", color: "var(--c-text)" }}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--c-accent)", opacity: i === 1 ? 0.6 : 1 }} />
            {m?.displayName ?? `Model ${i === 0 ? "A" : "B"}`}
            {m?.badge && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-900/60 text-blue-300 font-medium">
                {m.badge}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Entries */}
      {entries.map(entry => (
        <div key={entry.id} className="flex flex-col gap-3">
          {/* User message — full width, right-aligned */}
          <div className="flex justify-end items-end gap-2">
            <div
              className="max-w-[65%] px-4 py-2.5 rounded-2xl rounded-br-sm text-sm leading-relaxed whitespace-pre-wrap"
              style={{ backgroundColor: "var(--c-user-bg)", color: "var(--c-user-text)" }}
            >
              {entry.userContent}
            </div>
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
              style={{ backgroundColor: "var(--c-surface)" }}
            >
              <User className="w-3.5 h-3.5" style={{ color: "var(--c-muted)" }} />
            </div>
          </div>

          {/* Two responses */}
          <div className="grid grid-cols-2 gap-3">
            {([
              { response: entry.responseA, isError: entry.isErrorA },
              { response: entry.responseB, isError: entry.isErrorB },
            ] as const).map(({ response, isError }, i) => (
              <div key={i}>
                {isError ? (
                  <div className="px-4 py-3 rounded-2xl text-sm bg-red-950/30 border border-red-900/50 text-red-300">
                    Error loading response
                  </div>
                ) : response ? (
                  <div
                    className="px-4 py-3 rounded-2xl text-sm leading-relaxed border"
                    style={{ backgroundColor: "var(--c-bot-bg)", borderColor: "var(--c-bot-border)", color: "var(--c-text)" }}
                  >
                    <MdContent content={response} />
                  </div>
                ) : (
                  <div
                    className="px-4 py-3 rounded-2xl border"
                    style={{ backgroundColor: "var(--c-bot-bg)", borderColor: "var(--c-bot-border)" }}
                  >
                    <TypingDots />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Divider */}
          <div className="h-px" style={{ backgroundColor: "var(--c-border)" }} />
        </div>
      ))}
    </div>
  );
}
