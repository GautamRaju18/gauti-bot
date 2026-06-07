"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import {
  Send, Sparkles, Paperclip, BookOpen, Globe, X,
  Square, Download, Bot, ChevronDown, Menu,
  Share2, Link2, Check, Loader2, CloudOff, Cloud, AlertTriangle,
} from "lucide-react";
import { useChatContext } from "@/context/chatContext";
import type { AttachedFile, SyncStatus } from "@/context/chatContext";
import { MessageBubble } from "./messageBubble";
import { CompareView } from "./compareView";
import { PromptLibrary } from "./promptLibrary";

const SUGGESTIONS = [
  "Explain how neural networks work",
  "Write a Python script to parse a CSV file",
  "What are REST API best practices?",
  "Help me debug: TypeError: undefined is not a function",
];

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

/** Rough token estimate: ~4 chars per token */
function estimateTokens(text: string) {
  return Math.ceil(text.length / 4);
}

// ── Export helpers ────────────────────────────────────────────────────────────

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

function exportAsJson(title: string, messages: { role: string; content: string; timestamp: number }[]) {
  downloadFile(
    `${title}.json`,
    JSON.stringify({ title, messages }, null, 2),
    "application/json"
  );
}

function exportAsTxt(title: string, messages: { role: string; content: string }[]) {
  const body = messages.map(m => `[${m.role.toUpperCase()}]\n${m.content}`).join("\n\n---\n\n");
  downloadFile(`${title}.txt`, `${title}\n${"=".repeat(title.length)}\n\n${body}`, "text/plain");
}

function exportAsMd(title: string, messages: { role: string; content: string }[]) {
  const body = messages
    .map(m => `**${m.role === "user" ? "You" : "Assistant"}**\n\n${m.content}`)
    .join("\n\n---\n\n");
  downloadFile(`${title}.md`, `# ${title}\n\n${body}`, "text/markdown");
}

// ── System prompt modal ───────────────────────────────────────────────────────

function SystemPromptModal({
  convId, current, onClose,
}: { convId: string; current: string; onClose: () => void }) {
  const { updateSystemPrompt } = useChatContext();
  const [value, setValue] = useState(current);

  function save() {
    updateSystemPrompt(convId, value);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="w-full max-w-lg rounded-2xl border shadow-xl flex flex-col gap-4 p-5"
        style={{ backgroundColor: "var(--c-surface)", borderColor: "var(--c-border)" }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bot className="w-4 h-4" style={{ color: "var(--c-accent)" }} />
            <h2 className="font-semibold text-sm" style={{ color: "var(--c-text)" }}>
              System Prompt / Persona
            </h2>
          </div>
          <button onClick={onClose} style={{ color: "var(--c-muted)" }}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs" style={{ color: "var(--c-muted)" }}>
          Set a custom instruction that applies to every message in this conversation.
          E.g. &ldquo;Act as a Python tutor&rdquo; or &ldquo;Reply only in bullet points&rdquo;.
        </p>

        <textarea
          value={value}
          onChange={e => setValue(e.target.value)}
          placeholder="You are a helpful assistant that…"
          rows={5}
          className="w-full rounded-xl px-4 py-3 text-sm resize-none focus:outline-none"
          style={{
            backgroundColor: "var(--c-input-bg)",
            border: "1px solid var(--c-input-border)",
            color: "var(--c-text)",
          }}
          onFocus={e => (e.target.style.borderColor = "var(--c-input-focus)")}
          onBlur={e  => (e.target.style.borderColor = "var(--c-input-border)")}
          autoFocus
        />

        <div className="flex justify-end gap-2">
          <button
            onClick={() => { setValue(""); updateSystemPrompt(convId, ""); onClose(); }}
            className="px-4 py-2 rounded-xl text-sm transition-colors"
            style={{ color: "var(--c-muted)", backgroundColor: "var(--c-hover)" }}
          >
            Clear
          </button>
          <button
            onClick={save}
            className="px-4 py-2 rounded-xl text-sm font-medium text-white transition-colors"
            style={{ backgroundColor: "var(--c-accent)" }}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Share modal ───────────────────────────────────────────────────────────────

function ShareModal({
  convId, isShared, shareUrl, onClose,
}: { convId: string; isShared: boolean; shareUrl: string | null; onClose: () => void }) {
  const { shareConversation, unshareConversation } = useChatContext();

  const [url,     setUrl]     = useState<string | null>(shareUrl);
  const [shared,  setShared]  = useState(isShared);
  const [busy,    setBusy]    = useState(false);
  const [copied,  setCopied]  = useState(false);
  const [error,   setError]   = useState<string | null>(null);

  async function enable() {
    setBusy(true);
    setError(null);
    const result = await shareConversation(convId);
    setBusy(false);
    if (result) { setUrl(result.url); setShared(true); }
    else setError("Couldn't create a share link. Make sure you're signed in and the database is connected.");
  }

  async function disable() {
    setBusy(true);
    await unshareConversation(convId);
    setBusy(false);
    setShared(false);
  }

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* ignore */ }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="w-full max-w-md rounded-2xl border shadow-xl flex flex-col gap-4 p-5"
        style={{ backgroundColor: "var(--c-surface)", borderColor: "var(--c-border)" }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4" style={{ color: "var(--c-accent)" }} />
            <h2 className="font-semibold text-sm" style={{ color: "var(--c-text)" }}>Share conversation</h2>
          </div>
          <button onClick={onClose} style={{ color: "var(--c-muted)" }}>
            <X className="w-4 h-4" />
          </button>
        </div>

        {!shared ? (
          <>
            <p className="text-xs leading-relaxed" style={{ color: "var(--c-muted)" }}>
              Anyone with the link will be able to view this conversation in read-only mode.
              Your other chats stay private — only this one will be public.
            </p>
            {error && <p className="text-xs" style={{ color: "#f87171" }}>{error}</p>}
            <button
              onClick={enable}
              disabled={busy}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white transition-colors disabled:opacity-60"
              style={{ backgroundColor: "var(--c-accent)" }}
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
              {busy ? "Creating link…" : "Create public link"}
            </button>
          </>
        ) : (
          <>
            <p className="text-xs leading-relaxed" style={{ color: "var(--c-muted)" }}>
              This conversation is publicly viewable at the link below. Anyone with the link can read it
              (no sign-in required) but can&apos;t send new messages.
            </p>
            <div className="flex items-center gap-2">
              <input
                readOnly
                value={url ?? ""}
                onFocus={e => e.target.select()}
                className="flex-1 min-w-0 px-3 py-2 text-xs rounded-lg font-mono truncate focus:outline-none"
                style={{ backgroundColor: "var(--c-input-bg)", border: "1px solid var(--c-input-border)", color: "var(--c-text)" }}
              />
              <button
                onClick={copy}
                title="Copy link"
                className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors"
                style={{ backgroundColor: "var(--c-hover)", color: "var(--c-text)" }}
              >
                {copied ? <><Check className="w-3.5 h-3.5 text-green-400" /> Copied</> : <><Link2 className="w-3.5 h-3.5" /> Copy</>}
              </button>
            </div>
            <button
              onClick={disable}
              disabled={busy}
              className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-medium transition-colors disabled:opacity-60"
              style={{ color: "#f87171", backgroundColor: "rgba(248,113,113,0.1)" }}
            >
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
              Stop sharing — make this chat private again
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ── Sync status indicator (multi-device) ─────────────────────────────────────

function SyncIndicator({ status }: { status: SyncStatus }) {
  const map: Record<SyncStatus, { icon: React.ReactNode; label: string; color: string }> = {
    idle:     { icon: <Cloud className="w-3 h-3" />,                          label: "Synced",        color: "var(--c-muted)" },
    syncing:  { icon: <Loader2 className="w-3 h-3 animate-spin" />,           label: "Syncing…",      color: "var(--c-accent)" },
    synced:   { icon: <Check className="w-3 h-3" />,                          label: "Synced",        color: "#34d399" },
    error:    { icon: <AlertTriangle className="w-3 h-3" />,                  label: "Sync failed",   color: "#f87171" },
    offline:  { icon: <CloudOff className="w-3 h-3" />,                       label: "Local only",    color: "var(--c-muted)" },
  };
  const { icon, label, color } = map[status];

  return (
    <span
      title={status === "offline" ? "Sign in to sync across devices" : label}
      className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded"
      style={{ color }}
    >
      {icon}
      {label}
    </span>
  );
}

// ── Export dropdown ───────────────────────────────────────────────────────────

function ExportMenu({ title, messages }: { title: string; messages: { role: string; content: string; timestamp: number }[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function close(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  if (messages.length === 0) return null;

  const formats = [
    { label: "Markdown (.md)",  action: () => exportAsMd(title, messages) },
    { label: "Plain text (.txt)", action: () => exportAsTxt(title, messages) },
    { label: "JSON (.json)",    action: () => exportAsJson(title, messages) },
  ];

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        title="Export conversation"
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-colors"
        style={{ color: "var(--c-muted)", backgroundColor: open ? "var(--c-hover)" : "transparent" }}
        onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-hover)"}
        onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = open ? "var(--c-hover)" : "transparent"}
      >
        <Download className="w-3.5 h-3.5" />
        Export
        <ChevronDown className="w-3 h-3" />
      </button>

      {open && (
        <div
          className="absolute right-0 top-full mt-1 w-44 rounded-xl border shadow-lg overflow-hidden z-20"
          style={{ backgroundColor: "var(--c-surface)", borderColor: "var(--c-border)" }}
        >
          {formats.map(f => (
            <button
              key={f.label}
              onClick={() => { f.action(); setOpen(false); }}
              className="w-full text-left px-3 py-2 text-xs transition-colors"
              style={{ color: "var(--c-text)" }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-hover)"}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = "transparent"}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Main chat window ──────────────────────────────────────────────────────────

export function ChatWindow() {
  const {
    currentConversation, sendMessage, isLoading, stopGeneration,
    compareMode, compareEntries, sendCompareMessage,
    modelId, compareModelId, allModels,
    webSearchEnabled, setWebSearchEnabled,
    createConversation,
    sidebarOpen, toggleSidebar,
    syncStatus,
  } = useChatContext();

  const messages = currentConversation.messages;

  const [input,          setInput]          = useState("");
  const [attachedFile,   setAttachedFile]   = useState<AttachedFile | null>(null);
  const [isParsingFile,  setIsParsingFile]  = useState(false);
  const [showPrompts,    setShowPrompts]    = useState(false);
  const [showSysPrompt,  setShowSysPrompt]  = useState(false);
  const [showShare,      setShowShare]      = useState(false);

  const endRef       = useRef<HTMLDivElement>(null);
  const textareaRef  = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, compareEntries, isLoading]);

  // ── Keyboard shortcuts ────────────────────────────────────────────────────
  const focusInput = useCallback(() => { textareaRef.current?.focus(); }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      if (e.key === "k" || e.key === "K") {
        e.preventDefault();
        createConversation();
        setTimeout(focusInput, 50);
      }
      if (e.key === "/" ) {
        e.preventDefault();
        focusInput();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [createConversation, focusInput]);

  // Token estimate
  const tokenEstimate = estimateTokens(input + (attachedFile ? attachedFile.content : ""));

  // ── File handling ─────────────────────────────────────────────────────────
  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setIsParsingFile(true);
    try {
      const isText = file.type.startsWith("text/") || file.name.endsWith(".md") || file.name.endsWith(".txt");
      const isPdf  = file.type === "application/pdf" || file.name.endsWith(".pdf");

      if (isText) {
        const text = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload  = ev => resolve(ev.target?.result as string);
          reader.onerror = () => reject(new Error("Failed to read file"));
          reader.readAsText(file);
        });
        setAttachedFile({ name: file.name, content: text, size: file.size });
      } else if (isPdf) {
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload  = ev => resolve((ev.target?.result as string).split(",")[1]);
          reader.onerror = () => reject(new Error("Failed to read file"));
          reader.readAsDataURL(file);
        });
        const res  = await fetch("/api/parse-file", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ base64, mimeType: file.type, filename: file.name }),
        });
        const data = await res.json() as { text?: string; error?: string };
        if (!res.ok) throw new Error(data.error || "Failed to parse PDF");
        setAttachedFile({ name: file.name, content: data.text ?? "", size: file.size });
      } else {
        alert("Unsupported file type. Please use .txt, .md, or .pdf");
      }
    } catch (err: unknown) {
      alert(`File error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsParsingFile(false);
    }
  }

  // ── Send ──────────────────────────────────────────────────────────────────
  const onSend = async () => {
    const content = input.trim();
    if (!content || isLoading) return;
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "48px";
    const fileOpt = attachedFile ? { attachedFile } : undefined;
    setAttachedFile(null);
    if (compareMode) {
      await sendCompareMessage(content, fileOpt);
    } else {
      await sendMessage(content, fileOpt);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); onSend(); }
  };

  const handleTextareaInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 200) + "px";
  };

  const isEmpty  = compareMode ? compareEntries.length === 0 : messages.length === 0;
  const modelA   = allModels.find(m => m.id === modelId);
  const modelB   = allModels.find(m => m.id === compareModelId);
  const hasPrompt = !!currentConversation.systemPrompt?.trim();

  return (
    <div className="flex-1 flex flex-col min-h-0" style={{ backgroundColor: "var(--c-bg)" }}>

      {/* ── Chat header ── */}
      <div
        className="flex items-center justify-between px-4 py-2 border-b shrink-0"
        style={{ borderColor: "var(--c-border)" }}
      >
        <div className="flex items-center gap-2">
          {/* Hamburger — always visible when sidebar is hidden */}
          {!sidebarOpen && (
            <button
              onClick={toggleSidebar}
              title="Open sidebar"
              className="w-7 h-7 flex items-center justify-center rounded-md transition-colors"
              style={{ color: "var(--c-muted)" }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = "var(--c-text)"; (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-hover)"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "var(--c-muted)"; (e.currentTarget as HTMLElement).style.backgroundColor = "transparent"; }}
            >
              <Menu className="w-4 h-4" />
            </button>
          )}
          <span className="text-sm font-medium truncate max-w-xs" style={{ color: "var(--c-text)" }}>
            {currentConversation.title === "New Chat" ? "GautiBot" : currentConversation.title}
          </span>
          {hasPrompt && (
            <span
              className="text-[10px] px-1.5 py-0.5 rounded font-medium"
              style={{ backgroundColor: "rgba(37,99,235,0.15)", color: "var(--c-accent)" }}
            >
              persona
            </span>
          )}
          {currentConversation.isShared && (
            <span
              className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded font-medium"
              style={{ backgroundColor: "rgba(52,211,153,0.12)", color: "#34d399" }}
            >
              <Share2 className="w-2.5 h-2.5" /> shared
            </span>
          )}
          <SyncIndicator status={syncStatus} />
        </div>

        <div className="flex items-center gap-1">
          {/* Share */}
          {messages.length > 0 && (
            <button
              onClick={() => setShowShare(true)}
              title="Share this conversation"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-colors"
              style={{
                color: currentConversation.isShared ? "#34d399" : "var(--c-muted)",
                backgroundColor: currentConversation.isShared ? "rgba(52,211,153,0.1)" : "transparent",
              }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-hover)"}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = currentConversation.isShared ? "rgba(52,211,153,0.1)" : "transparent"}
            >
              <Share2 className="w-3.5 h-3.5" />
              {currentConversation.isShared ? "Shared" : "Share"}
            </button>
          )}

          {/* System Prompt */}
          <button
            onClick={() => setShowSysPrompt(true)}
            title="Set system prompt / persona"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-colors"
            style={{
              color: hasPrompt ? "var(--c-accent)" : "var(--c-muted)",
              backgroundColor: hasPrompt ? "rgba(37,99,235,0.1)" : "transparent",
            }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-hover)"}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = hasPrompt ? "rgba(37,99,235,0.1)" : "transparent"}
          >
            <Bot className="w-3.5 h-3.5" />
            {hasPrompt ? "Persona set" : "System prompt"}
          </button>

          {/* Export */}
          <ExportMenu
            title={currentConversation.title}
            messages={messages}
          />
        </div>
      </div>

      {/* ── Messages ── */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        {isEmpty ? (
          <div className="h-full flex flex-col items-center justify-center gap-8 select-none">
            <div className="flex flex-col items-center gap-3">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg"
                style={{ backgroundColor: "var(--c-accent)" }}
              >
                <Sparkles className="w-7 h-7 text-white" />
              </div>
              <h1 className="text-2xl font-semibold" style={{ color: "var(--c-text)" }}>
                {compareMode
                  ? `${modelA?.displayName ?? "Model A"} vs ${modelB?.displayName ?? "Model B"}`
                  : "How can I help you?"}
              </h1>
              <p className="text-sm" style={{ color: "var(--c-muted)" }}>
                {compareMode
                  ? "Same prompt — two models — see who does it better"
                  : "Ask me anything — code, ideas, analysis, or just chat."}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 max-w-lg w-full">
              {SUGGESTIONS.map(s => (
                <button
                  key={s}
                  onClick={() => compareMode ? sendCompareMessage(s) : sendMessage(s)}
                  disabled={isLoading}
                  className="text-left px-4 py-3 rounded-xl border text-sm transition-colors disabled:opacity-50"
                  style={{
                    backgroundColor: "var(--c-surface)",
                    borderColor: "var(--c-border)",
                    color: "var(--c-text)",
                  }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-hover)"}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-surface)"}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : compareMode ? (
          <div className="max-w-5xl mx-auto">
            <CompareView entries={compareEntries} modelA={modelA} modelB={modelB} />
          </div>
        ) : (
          <div className="max-w-3xl mx-auto flex flex-col gap-4">
            {messages.map((msg, i) => {
              const isLast      = i === messages.length - 1;
              // The last message is the streaming placeholder when loading
              const isStreaming = isLoading && isLast && msg.role === "assistant";
              return (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  isLast={isLast}
                  isStreaming={isStreaming}
                />
              );
            })}
            {/* Only show dots if loading but no assistant placeholder yet */}
            {isLoading && (messages.length === 0 || messages[messages.length - 1].role === "user") && (
              <div className="flex items-end gap-3">
                <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: "var(--c-surface)" }}>
                  <Sparkles className="w-3.5 h-3.5" style={{ color: "var(--c-accent)" }} />
                </div>
                <div className="rounded-2xl rounded-bl-sm px-4 py-3 border" style={{ backgroundColor: "var(--c-bot-bg)", borderColor: "var(--c-bot-border)" }}>
                  <div className="flex gap-1.5 items-center h-4">
                    <span className="w-1.5 h-1.5 rounded-full animate-bounce [animation-delay:0ms]"   style={{ backgroundColor: "var(--c-muted)" }} />
                    <span className="w-1.5 h-1.5 rounded-full animate-bounce [animation-delay:150ms]" style={{ backgroundColor: "var(--c-muted)" }} />
                    <span className="w-1.5 h-1.5 rounded-full animate-bounce [animation-delay:300ms]" style={{ backgroundColor: "var(--c-muted)" }} />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* ── Input area ── */}
      <div className="border-t p-4" style={{ borderColor: "var(--c-border)" }}>
        <div className="max-w-3xl mx-auto flex flex-col gap-2">

          {/* Attached-file badge */}
          {attachedFile && (
            <div
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs w-fit"
              style={{ backgroundColor: "var(--c-surface)", border: "1px solid var(--c-border)" }}
            >
              <Paperclip className="w-3 h-3 shrink-0" style={{ color: "var(--c-accent)" }} />
              <span className="font-medium" style={{ color: "var(--c-text)" }}>{attachedFile.name}</span>
              <span style={{ color: "var(--c-muted)" }}>({formatSize(attachedFile.size)})</span>
              <button
                onClick={() => setAttachedFile(null)}
                className="ml-1 rounded p-0.5"
                style={{ color: "var(--c-muted)" }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "#f87171"}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "var(--c-muted)"}
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Textarea + Send / Stop */}
          <div className="flex gap-2 items-end">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleTextareaInput}
              onKeyDown={handleKeyDown}
              placeholder={
                compareMode
                  ? `Compare with ${modelA?.displayName ?? "A"} & ${modelB?.displayName ?? "B"}…`
                  : attachedFile
                  ? `Ask something about ${attachedFile.name}…`
                  : "Message GautiBot…"
              }
              rows={1}
              disabled={isLoading}
              className="flex-1 resize-none px-4 py-3 rounded-xl text-sm focus:outline-none disabled:opacity-50 transition-colors overflow-hidden"
              style={{
                minHeight: "48px", maxHeight: "200px",
                backgroundColor: "var(--c-input-bg)",
                border: "1px solid var(--c-input-border)",
                color: "var(--c-text)",
              }}
              onFocus={e => (e.target.style.borderColor = "var(--c-input-focus)")}
              onBlur={e  => (e.target.style.borderColor = "var(--c-input-border)")}
            />

            {isLoading ? (
              /* Stop button */
              <button
                onClick={stopGeneration}
                title="Stop generating"
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors"
                style={{ backgroundColor: "var(--c-surface)", border: "1px solid var(--c-border)" }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = "#fee2e2"}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-surface)"}
              >
                <Square className="w-4 h-4 fill-current" style={{ color: "#f87171" }} />
              </button>
            ) : (
              /* Send button */
              <button
                onClick={onSend}
                disabled={!input.trim() || isLoading}
                className="w-10 h-10 rounded-xl flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
                style={{ backgroundColor: "var(--c-accent)" }}
                onMouseEnter={e => { if (input.trim()) (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-accent-h)"; }}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-accent)"}
              >
                <Send className="w-4 h-4 text-white" />
              </button>
            )}
          </div>

          {/* Toolbar */}
          <div className="flex items-center gap-0.5">
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.pdf,text/*,application/pdf"
              onChange={handleFileSelected}
              className="hidden"
            />

            {/* Attach */}
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isParsingFile}
              title="Attach file (.txt, .md, or .pdf)"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs transition-colors disabled:opacity-50"
              style={{ color: attachedFile ? "var(--c-accent)" : "var(--c-muted)" }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-hover)"}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = "transparent"}
            >
              <Paperclip className="w-3.5 h-3.5" />
              {isParsingFile ? "Reading…" : "Attach"}
            </button>

            {/* Prompt library */}
            <button
              onClick={() => setShowPrompts(true)}
              title="Open prompt library"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs transition-colors"
              style={{ color: "var(--c-muted)" }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-hover)"}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = "transparent"}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Prompts
            </button>

            {/* Web search */}
            <button
              onClick={() => setWebSearchEnabled(!webSearchEnabled)}
              title={webSearchEnabled ? "Web search ON — click to disable" : "Enable web search"}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs transition-colors"
              style={{
                color: webSearchEnabled ? "var(--c-accent)" : "var(--c-muted)",
                backgroundColor: webSearchEnabled ? "rgba(37,99,235,0.12)" : "transparent",
              }}
              onMouseEnter={e => { if (!webSearchEnabled) (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-hover)"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = webSearchEnabled ? "rgba(37,99,235,0.12)" : "transparent"; }}
            >
              <Globe className="w-3.5 h-3.5" />
              {webSearchEnabled ? "Web: ON" : "Web search"}
            </button>

            <div className="flex-1" />

            {/* Token counter */}
            {input.length > 0 && (
              <span className="text-[11px] tabular-nums" style={{ color: "var(--c-muted)" }}>
                ~{tokenEstimate} tokens
              </span>
            )}

            <p className="text-[11px] ml-2" style={{ color: "var(--c-muted)" }}>
              {compareMode ? "Both models respond simultaneously" : "Shift+Enter for new line"}
            </p>
          </div>
        </div>
      </div>

      {/* ── Prompt library drawer ── */}
      <PromptLibrary
        isOpen={showPrompts}
        onClose={() => setShowPrompts(false)}
        onSelect={content => {
          setInput(content);
          setTimeout(() => textareaRef.current?.focus(), 50);
        }}
        currentInput={input}
      />

      {/* ── System prompt modal ── */}
      {showSysPrompt && (
        <SystemPromptModal
          convId={currentConversation.id}
          current={currentConversation.systemPrompt ?? ""}
          onClose={() => setShowSysPrompt(false)}
        />
      )}

      {/* ── Share modal ── */}
      {showShare && (
        <ShareModal
          convId={currentConversation.id}
          isShared={!!currentConversation.isShared}
          shareUrl={currentConversation.shareSlug ? `${window.location.origin}/share/${currentConversation.shareSlug}` : null}
          onClose={() => setShowShare(false)}
        />
      )}
    </div>
  );
}
