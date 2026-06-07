"use client";
import { useState, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/cjs/styles/prism";
import { Message, useChatContext } from "@/context/chatContext";
import { User, Sparkles, Copy, Check, RotateCcw, Pencil } from "lucide-react";

// ── Timestamp helper ──────────────────────────────────────────────────────────
function formatTime(ts: number): string {
  if (!ts) return "";
  const d = new Date(ts);
  const now = new Date();
  const diffMin = Math.floor((now.getTime() - d.getTime()) / 60000);
  if (diffMin < 1)    return "just now";
  if (diffMin < 60)   return `${diffMin}m ago`;
  if (diffMin < 1440) return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

// ── Copy-to-clipboard button ──────────────────────────────────────────────────
function CopyButton({ text, className = "" }: { text: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* ignore */ }
  }, [text]);

  return (
    <button
      onClick={copy}
      title={copied ? "Copied!" : "Copy"}
      className={`w-6 h-6 flex items-center justify-center rounded transition-opacity ${className}`}
      style={{ color: "var(--c-muted)" }}
      onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "var(--c-text)"}
      onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "var(--c-muted)"}
    >
      {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

// ── Code block with language tag + copy button ───────────────────────────────
function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { /* ignore */ }
  };

  return (
    <div className="my-2 rounded-lg overflow-hidden" style={{ border: "1px solid var(--c-border)" }}>
      {/* Header bar */}
      <div className="flex items-center justify-between px-3 py-1.5" style={{ backgroundColor: "#1e1e2e", borderBottom: "1px solid var(--c-border)" }}>
        <span className="text-[10px] font-mono" style={{ color: "#7f849c" }}>{language || "plaintext"}</span>
        <button
          onClick={copy}
          title={copied ? "Copied!" : "Copy code"}
          className="flex items-center gap-1 text-[10px] rounded px-1.5 py-0.5 transition-colors"
          style={{ color: "#7f849c", backgroundColor: "transparent" }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = "#cdd6f4"; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "#7f849c"; }}
        >
          {copied ? <><Check className="w-3 h-3 text-green-400" /> Copied</> : <><Copy className="w-3 h-3" /> Copy</>}
        </button>
      </div>
      <SyntaxHighlighter
        style={oneDark as Record<string, React.CSSProperties>}
        language={language || "text"}
        PreTag="div"
        customStyle={{ margin: 0, borderRadius: 0, fontSize: "12px", padding: "14px" }}
        codeTagProps={{ style: { fontFamily: "var(--font-mono, 'JetBrains Mono', Consolas, monospace)" } }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}

// ── LaTeX delimiter normalizer ────────────────────────────────────────────────
// Models commonly emit LaTeX using \( ... \) (inline) and \[ ... \] (display)
// delimiters. CommonMark treats backslash + punctuation as an escape sequence,
// so by the time react-markdown's parser sees `\(`, the backslash is already
// gone — leaving bare `(...)` that no math plugin can recognize. We normalize
// these (and bare $$ / $ which already work) to remark-math's expected
// `$...$` / `$$...$$` syntax *before* the markdown parser runs, so the
// delimiters survive intact.
function normalizeLatexDelimiters(text: string): string {
  return text
    .replace(/\\\[([\s\S]+?)\\\]/g, (_m, expr: string) => `$$${expr}$$`)
    .replace(/\\\(([\s\S]+?)\\\)/g, (_m, expr: string) => `$${expr}$`);
}

// ── Markdown renderer ─────────────────────────────────────────────────────────
export function BotContent({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[rehypeKatex]}
      components={{
        h1: ({ children }) => <h1 className="text-lg font-bold mt-3 mb-1 first:mt-0" style={{ color: "var(--c-text)" }}>{children}</h1>,
        h2: ({ children }) => <h2 className="text-base font-semibold mt-3 mb-1 first:mt-0" style={{ color: "var(--c-text)" }}>{children}</h2>,
        h3: ({ children }) => <h3 className="text-sm font-semibold mt-2 mb-0.5 first:mt-0" style={{ color: "var(--c-text)" }}>{children}</h3>,
        p:  ({ children }) => <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>,

        code({ className, children, ...props }) {
          const match  = /language-(\w+)/.exec(className || "");
          const lang   = match?.[1] ?? "";
          const code   = String(children).replace(/\n$/, "");
          const isBlock = !!match;

          if (isBlock) return <CodeBlock language={lang} code={code} />;

          return (
            <code
              className="px-1.5 py-0.5 rounded text-xs font-mono"
              style={{ backgroundColor: "var(--c-input-bg)", color: "var(--c-accent)", border: "1px solid var(--c-border)" }}
              {...props}
            >
              {children}
            </code>
          );
        },

        pre: ({ children }) => <>{children}</>,   // CodeBlock already wraps in <div>

        ul:  ({ children }) => <ul className="list-disc list-outside pl-5 mb-2 space-y-0.5">{children}</ul>,
        ol:  ({ children }) => <ol className="list-decimal list-outside pl-5 mb-2 space-y-0.5">{children}</ol>,
        li:  ({ children }) => <li className="leading-relaxed">{children}</li>,

        strong: ({ children }) => <strong className="font-semibold" style={{ color: "var(--c-text)" }}>{children}</strong>,
        em:     ({ children }) => <em className="italic" style={{ color: "var(--c-text)" }}>{children}</em>,

        blockquote: ({ children }) => (
          <blockquote className="border-l-4 pl-3 my-2 italic" style={{ borderColor: "var(--c-accent)", color: "var(--c-muted)" }}>
            {children}
          </blockquote>
        ),

        hr: () => <hr className="my-3" style={{ borderColor: "var(--c-border)" }} />,

        a: ({ href, children }) => (
          <a href={href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2" style={{ color: "var(--c-accent)" }}>
            {children}
          </a>
        ),

        table: ({ children }) => (
          <div className="overflow-x-auto my-2">
            <table className="w-full text-xs border-collapse" style={{ borderColor: "var(--c-border)" }}>{children}</table>
          </div>
        ),
        thead: ({ children }) => <thead style={{ backgroundColor: "var(--c-surface)" }}>{children}</thead>,
        th: ({ children }) => (
          <th className="px-3 py-2 text-left font-semibold border" style={{ borderColor: "var(--c-border)", color: "var(--c-text)" }}>{children}</th>
        ),
        td: ({ children }) => (
          <td className="px-3 py-1.5 border" style={{ borderColor: "var(--c-border)", color: "var(--c-text)" }}>{children}</td>
        ),
      }}
    >
      {normalizeLatexDelimiters(content)}
    </ReactMarkdown>
  );
}

// ── Typing cursor (shown while streaming) ────────────────────────────────────
function TypingCursor() {
  return (
    <span className="inline-block w-0.5 h-4 ml-0.5 align-text-bottom animate-pulse rounded" style={{ backgroundColor: "var(--c-accent)" }} />
  );
}

// ── Main MessageBubble ────────────────────────────────────────────────────────
export function MessageBubble({
  message,
  isLast = false,
  isStreaming = false,
}: {
  message: Message;
  isLast?: boolean;
  isStreaming?: boolean;
}) {
  const { regenerateResponse, editAndResend, isLoading } = useChatContext();

  const [editing,     setEditing]     = useState(false);
  const [editContent, setEditContent] = useState(message.content);

  const isUser = message.role === "user";
  const timeLabel = formatTime(message.timestamp);

  // ── User bubble ──────────────────────────────────────────────────────────
  if (isUser) {
    return (
      <div className="group flex justify-end items-end gap-3">
        <div className="flex flex-col items-end gap-1 max-w-[80%]">
          {editing ? (
            /* Edit input */
            <div className="w-full flex flex-col gap-2">
              <textarea
                value={editContent}
                onChange={e => setEditContent(e.target.value)}
                rows={Math.min(8, editContent.split("\n").length + 1)}
                className="w-full px-3 py-2 text-sm rounded-xl resize-none focus:outline-none"
                style={{
                  backgroundColor: "var(--c-input-bg)",
                  border: "1px solid var(--c-accent)",
                  color: "var(--c-text)",
                }}
                onKeyDown={e => {
                  if (e.key === "Escape") { setEditing(false); setEditContent(message.content); }
                  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                    e.preventDefault();
                    setEditing(false);
                    editAndResend(message.id, editContent.trim() || message.content);
                  }
                }}
                autoFocus
              />
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => { setEditing(false); setEditContent(message.content); }}
                  className="px-3 py-1 text-xs rounded-lg"
                  style={{ color: "var(--c-muted)", backgroundColor: "var(--c-surface)", border: "1px solid var(--c-border)" }}
                >
                  Cancel
                </button>
                <button
                  onClick={() => { setEditing(false); editAndResend(message.id, editContent.trim() || message.content); }}
                  className="px-3 py-1 text-xs rounded-lg font-medium"
                  style={{ color: "#fff", backgroundColor: "var(--c-accent)" }}
                >
                  Send ⌘↵
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="relative flex items-end gap-1">
                {/* Edit button — left of bubble on hover */}
                {!isLoading && (
                  <button
                    onClick={() => { setEditing(true); setEditContent(message.content); }}
                    title="Edit & resend"
                    className="opacity-0 group-hover:opacity-100 w-6 h-6 flex items-center justify-center rounded transition-opacity"
                    style={{ color: "var(--c-muted)" }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "var(--c-text)"}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "var(--c-muted)"}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                )}
                <div
                  className="px-4 py-2.5 rounded-2xl rounded-br-sm text-sm leading-relaxed whitespace-pre-wrap"
                  style={{ backgroundColor: "var(--c-user-bg)", color: "var(--c-user-text)" }}
                >
                  {message.content}
                </div>
              </div>
              {timeLabel && (
                <span className="text-[10px] px-1" style={{ color: "var(--c-muted)" }}>{timeLabel}</span>
              )}
            </>
          )}
        </div>
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
          style={{ backgroundColor: "var(--c-surface)" }}
        >
          <User className="w-3.5 h-3.5" style={{ color: "var(--c-muted)" }} />
        </div>
      </div>
    );
  }

  // ── Bot bubble ───────────────────────────────────────────────────────────
  return (
    <div className="group flex items-start gap-3">
      <div
        className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5"
        style={{ backgroundColor: "var(--c-surface)" }}
      >
        <Sparkles className="w-3.5 h-3.5" style={{ color: "var(--c-accent)" }} />
      </div>

      <div className="flex flex-col gap-1 min-w-0 max-w-[85%]">
        <div
          className={`px-4 py-2.5 rounded-2xl rounded-bl-sm text-sm border ${
            message.isError ? "bg-red-950/30 border-red-900/50 text-red-300" : ""
          }`}
          style={message.isError ? {} : {
            backgroundColor: "var(--c-bot-bg)",
            borderColor: "var(--c-bot-border)",
            color: "var(--c-text)",
          }}
        >
          {message.isError ? (
            message.content
          ) : (
            <>
              <BotContent content={message.content} />
              {isStreaming && !message.content && <TypingCursor />}
              {isStreaming && message.content && (
                <span className="inline"><TypingCursor /></span>
              )}
            </>
          )}
        </div>

        {/* Action row — shown on hover (or if last message) */}
        {!message.isError && (
          <div className={`flex items-center gap-1 pl-1 transition-opacity ${isLast ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}>
            {timeLabel && (
              <span className="text-[10px] mr-1" style={{ color: "var(--c-muted)" }}>{timeLabel}</span>
            )}
            <CopyButton text={message.content} />
            {isLast && !isLoading && (
              <button
                onClick={() => regenerateResponse()}
                title="Regenerate response"
                className="w-6 h-6 flex items-center justify-center rounded transition-opacity"
                style={{ color: "var(--c-muted)" }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "var(--c-text)"}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "var(--c-muted)"}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
        {message.isError && timeLabel && (
          <span className="text-[10px] px-1" style={{ color: "var(--c-muted)" }}>{timeLabel}</span>
        )}
      </div>
    </div>
  );
}
