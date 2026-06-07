"use client";
import { createContext, useContext, useState, useEffect, useRef, ReactNode } from "react";
import { DEFAULT_MODEL_ID, MODELS, ModelConfig } from "@/lib/models";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  isError?: boolean;
  timestamp: number;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  modelId: string;
  systemPrompt?: string;
  pinned?: boolean;
  isShared?: boolean;
  shareSlug?: string;
}

export type SyncStatus = "idle" | "syncing" | "synced" | "error" | "offline";

export interface CompareEntry {
  id: string;
  userContent: string;
  responseA?: string;
  responseB?: string;
  isErrorA?: boolean;
  isErrorB?: boolean;
}

export interface AttachedFile {
  name: string;
  content: string;
  size: number;
}

export interface SendMessageOpts {
  attachedFile?: AttachedFile | null;
}

interface ChatContextValue {
  // Models
  modelId: string;
  setModelId: (id: string) => void;
  allModels: ModelConfig[];
  customModels: ModelConfig[];
  addCustomModel: (m: Omit<ModelConfig, "id">) => void;
  removeCustomModel: (id: string) => void;

  // Chat
  conversations: Conversation[];
  currentConversation: Conversation;
  isLoading: boolean;
  createConversation: () => void;
  setCurrentConversation: (id: string) => void;
  clearConversations: () => void;
  sendMessage: (content: string, opts?: SendMessageOpts) => Promise<void>;
  regenerateResponse: (altModelId?: string) => Promise<void>;
  editAndResend: (messageId: string, newContent: string) => Promise<void>;
  renameConversation: (id: string, title: string) => void;
  togglePin: (id: string) => void;
  updateSystemPrompt: (id: string, prompt: string) => void;
  stopGeneration: () => void;

  // Sharing
  shareConversation: (id: string) => Promise<{ slug: string; url: string } | null>;
  unshareConversation: (id: string) => Promise<void>;

  // Sync status (multi-device)
  syncStatus: SyncStatus;

  // Sidebar (mobile)
  sidebarOpen: boolean;
  toggleSidebar: () => void;

  // Temperature
  temperature: number;
  setTemperature: (t: number) => void;

  // Web search
  webSearchEnabled: boolean;
  setWebSearchEnabled: (v: boolean) => void;

  // Compare mode
  compareMode: boolean;
  setCompareMode: (v: boolean) => void;
  compareModelId: string;
  setCompareModelId: (id: string) => void;
  compareEntries: CompareEntry[];
  sendCompareMessage: (content: string, opts?: SendMessageOpts) => Promise<void>;

  // Usage stats
  usageStats: Record<string, number>;
  resetStats: () => void;
}

// ── Context ───────────────────────────────────────────────────────────────────

const ChatContext = createContext<ChatContextValue | undefined>(undefined);

function newConv(modelId: string): Conversation {
  return { id: crypto.randomUUID(), title: "New Chat", messages: [], modelId };
}

function fmtSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

const HAS_DB = !!process.env.NEXT_PUBLIC_SUPABASE_URL;

// ── Provider ──────────────────────────────────────────────────────────────────

export function ChatProvider({
  children,
  initialUserId = null,
}: {
  children: ReactNode;
  initialUserId?: string | null;
}) {
  const [modelId,    setModelId]    = useState(DEFAULT_MODEL_ID);
  const [convs,      setConvs]      = useState<Conversation[]>([]);
  const [current,    setCurrent]    = useState<Conversation>(() => newConv(DEFAULT_MODEL_ID));
  const [isLoading,  setIsLoading]  = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [temperature,      setTemperature]      = useState(0.7);
  const [webSearchEnabled, setWebSearchEnabled] = useState(false);
  const [compareMode,      setCompareModeRaw]   = useState(false);
  const [compareModelId,   setCompareModelId]   = useState(DEFAULT_MODEL_ID);
  const [compareEntries,   setCompareEntries]   = useState<CompareEntry[]>([]);
  const [usageStats,       setUsageStats]       = useState<Record<string, number>>({});
  const [customModels,     setCustomModels]     = useState<ModelConfig[]>([]);
  const [syncStatus,       setSyncStatus]       = useState<SyncStatus>(initialUserId && HAS_DB ? "idle" : "offline");

  const abortRef = useRef<AbortController | null>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Bootstrap ─────────────────────────────────────────────────────────────
  useEffect(() => {
    try {
      const stats  = localStorage.getItem("gb-stats");
      const custom = localStorage.getItem("gb-custom-models");
      if (stats)  setUsageStats(JSON.parse(stats));
      if (custom) setCustomModels(JSON.parse(custom));
    } catch {}
  }, []);

  useEffect(() => {
    if (!initialUserId || !HAS_DB) return;
    fetch("/api/db/conversations")
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data.conversations) && data.conversations.length > 0) {
          setConvs(data.conversations);
          const latest = data.conversations[0] as Conversation;
          setCurrent(latest);
          setModelId(latest.modelId || DEFAULT_MODEL_ID);
        }
      })
      .catch(() => {});
  }, [initialUserId]);

  // ── Helpers ───────────────────────────────────────────────────────────────
  function syncToDb(conv: Conversation) {
    if (!initialUserId || !HAS_DB) return;

    setSyncStatus("syncing");
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);

    fetch("/api/db/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversation: conv }),
    })
      .then(r => {
        setSyncStatus(r.ok ? "synced" : "error");
        if (r.ok) syncTimerRef.current = setTimeout(() => setSyncStatus("idle"), 2500);
      })
      .catch(() => setSyncStatus("error"));
  }

  const allModels = [...MODELS, ...customModels];

  function toggleSidebar() { setSidebarOpen(v => !v); }
  function setCompareMode(v: boolean) { setCompareModeRaw(v); if (!v) setCompareEntries([]); }

  // ── Conversations ─────────────────────────────────────────────────────────
  function createConversation() {
    const conv = newConv(modelId);
    setConvs(c => [conv, ...c]);
    setCurrent(conv);
    setCompareEntries([]);
  }

  function setCurrentConversation(id: string) {
    const found = convs.find(c => c.id === id);
    if (found) { setCurrent(found); setCompareEntries([]); }
  }

  function renameConversation(id: string, title: string) {
    const trimmed = title.trim() || "New Chat";
    setConvs(prev => prev.map(c => c.id === id ? { ...c, title: trimmed } : c));
    setCurrent(prev => prev.id === id ? { ...prev, title: trimmed } : prev);
    const conv = convs.find(c => c.id === id);
    if (conv) syncToDb({ ...conv, title: trimmed });
  }

  function togglePin(id: string) {
    setConvs(prev => prev.map(c => c.id === id ? { ...c, pinned: !c.pinned } : c));
    setCurrent(prev => prev.id === id ? { ...prev, pinned: !prev.pinned } : prev);
  }

  function updateSystemPrompt(id: string, prompt: string) {
    setConvs(prev => prev.map(c => c.id === id ? { ...c, systemPrompt: prompt } : c));
    setCurrent(prev => {
      if (prev.id !== id) return prev;
      const updated = { ...prev, systemPrompt: prompt };
      syncToDb(updated);
      return updated;
    });
  }

  async function shareConversation(id: string): Promise<{ slug: string; url: string } | null> {
    if (!initialUserId || !HAS_DB) return null;
    try {
      const res = await fetch("/api/db/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await res.json() as { slug?: string; url?: string; error?: string };
      if (!res.ok || !data.slug || !data.url) throw new Error(data.error || "Failed to create share link");

      const patch = (c: Conversation): Conversation => c.id === id ? { ...c, isShared: true, shareSlug: data.slug } : c;
      setConvs(prev => prev.map(patch));
      setCurrent(prev => patch(prev));

      return { slug: data.slug, url: data.url };
    } catch {
      return null;
    }
  }

  async function unshareConversation(id: string): Promise<void> {
    if (!initialUserId || !HAS_DB) return;
    try {
      await fetch("/api/db/share", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
    } catch { /* non-fatal */ }

    const patch = (c: Conversation): Conversation => c.id === id ? { ...c, isShared: false } : c;
    setConvs(prev => prev.map(patch));
    setCurrent(prev => patch(prev));
  }

  function clearConversations() {
    const ids = convs.map(c => c.id);
    setConvs([]);
    setCurrent(newConv(modelId));
    setCompareEntries([]);
    if (initialUserId && HAS_DB) {
      ids.forEach(id =>
        fetch("/api/db/conversations", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id }),
        }).catch(() => {})
      );
    }
  }

  function stopGeneration() { abortRef.current?.abort(); }

  // ── Custom models ─────────────────────────────────────────────────────────
  function addCustomModel(m: Omit<ModelConfig, "id">) {
    const model: ModelConfig = { ...m, id: crypto.randomUUID() };
    setCustomModels(prev => {
      const updated = [...prev, model];
      localStorage.setItem("gb-custom-models", JSON.stringify(updated));
      return updated;
    });
  }

  function removeCustomModel(id: string) {
    setCustomModels(prev => {
      const updated = prev.filter(m => m.id !== id);
      localStorage.setItem("gb-custom-models", JSON.stringify(updated));
      return updated;
    });
  }

  // ── Stats ─────────────────────────────────────────────────────────────────
  function bumpStats(mId: string) {
    setUsageStats(prev => {
      const updated = { ...prev, [mId]: (prev[mId] || 0) + 1 };
      localStorage.setItem("gb-stats", JSON.stringify(updated));
      return updated;
    });
  }

  function resetStats() {
    setUsageStats({});
    localStorage.removeItem("gb-stats");
  }

  // ── Streaming API call ────────────────────────────────────────────────────
  async function callApi(
    mId: string,
    messages: Array<{ role: string; content: string }>,
    temp: number,
    signal?: AbortSignal,
    onChunk?: (accumulated: string) => void,
  ): Promise<string> {
    const model = allModels.find(m => m.id === mId);
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        modelId: mId,
        apiModelId: model?.apiModelId,
        provider: model?.provider,
        messages,
        temperature: temp,
        ...(model?.provider === "custom" && {
          customApiKey: model.customApiKey,
          customBaseUrl: model.customBaseUrl,
        }),
      }),
      signal,
    });

    // Non-streaming error response
    if (!res.ok) {
      const data = await res.json() as { error?: string };
      throw new Error(data.error || "Request failed");
    }

    // Stream the text/plain response
    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let accumulated = "";

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        accumulated += chunk;
        onChunk?.(accumulated);
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") throw err;
      // Partial read — return what we have
    }

    return accumulated || "(no response)";
  }

  // ── Build API messages (file + web search + system prompt) ────────────────
  async function buildApiMessages(
    userText: string,
    previousMessages: Message[],
    opts?: SendMessageOpts,
    systemPrompt?: string,
  ): Promise<{ displayContent: string; apiMessages: Array<{ role: string; content: string }> }> {
    let apiContent    = userText;
    let displayContent = userText;
    const systemMessages: Array<{ role: string; content: string }> = [];

    if (systemPrompt?.trim()) {
      systemMessages.push({ role: "system", content: systemPrompt.trim() });
    }

    if (opts?.attachedFile) {
      displayContent = `📎 **${opts.attachedFile.name}** (${fmtSize(opts.attachedFile.size)})\n\n${userText}`;
      apiContent     = `[Attached file: ${opts.attachedFile.name}]\n\n${opts.attachedFile.content}\n\n---\n\n${userText}`;
    }

    if (webSearchEnabled) {
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(userText.slice(0, 200))}`);
        const d = await r.json() as { answer?: string; results?: Array<{ title: string; url: string; content: string }> };
        if (d.results?.length) {
          const srcs = d.results.map((s, i) => `[${i + 1}] ${s.title}\n${s.url}\n${s.content}`).join("\n\n");
          systemMessages.push({
            role: "system",
            content: d.answer ? `Web search answer: ${d.answer}\n\nSources:\n${srcs}` : `Web search results:\n${srcs}`,
          });
        }
      } catch { /* non-fatal */ }
    }

    const history = previousMessages.map(m => ({ role: m.role, content: m.content }));
    return { displayContent, apiMessages: [...systemMessages, ...history, { role: "user", content: apiContent }] };
  }

  // ── Core send helper (shared by sendMessage / regenerate / editAndResend) ─
  async function _doSend(
    content: string,
    baseConv: Conversation,
    targetModelId: string,
    isNewConv: boolean,
    opts?: SendMessageOpts,
  ) {
    const title = baseConv.messages.length === 0 ? content.slice(0, 40) : baseConv.title;

    const { displayContent, apiMessages } = await buildApiMessages(
      content, baseConv.messages, opts, baseConv.systemPrompt,
    );

    // Add user message
    const userMsg: Message = { id: crypto.randomUUID(), role: "user", content: displayContent, timestamp: Date.now() };
    const withUser: Conversation = { ...baseConv, title, messages: [...baseConv.messages, userMsg] };
    setCurrent(withUser);
    setConvs(prev => isNewConv ? [withUser, ...prev] : prev.map(c => c.id === withUser.id ? withUser : c));

    // Add streaming placeholder
    const placeholderId = crypto.randomUUID();
    const placeholder: Message = { id: placeholderId, role: "assistant", content: "", timestamp: Date.now() };
    const withPlaceholder: Conversation = { ...withUser, messages: [...withUser.messages, placeholder] };
    setCurrent(withPlaceholder);
    setConvs(prev => prev.map(c => c.id === withPlaceholder.id ? withPlaceholder : c));

    setIsLoading(true);
    abortRef.current = new AbortController();

    function patchPlaceholder(content: string) {
      setCurrent(prev => ({ ...prev, messages: prev.messages.map(m => m.id === placeholderId ? { ...m, content } : m) }));
      setConvs(prev => prev.map(c => ({ ...c, messages: c.messages.map(m => m.id === placeholderId ? { ...m, content } : m) })));
    }

    try {
      const text = await callApi(targetModelId, apiMessages, temperature, abortRef.current.signal, patchPlaceholder);
      const finalMsg: Message = { id: placeholderId, role: "assistant", content: text, timestamp: Date.now() };
      const withBot: Conversation = {
        ...withPlaceholder,
        messages: withPlaceholder.messages.map(m => m.id === placeholderId ? finalMsg : m),
      };
      setCurrent(prev => prev.id === withBot.id ? withBot : prev);
      setConvs(prev => prev.map(c => c.id === withBot.id ? withBot : c));
      bumpStats(targetModelId);
      syncToDb(withBot);
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        // Keep partial streamed content — just stop
        return;
      }
      const msg = err instanceof Error ? err.message : String(err);
      patchPlaceholder(`Error: ${msg}`);
      setCurrent(prev => ({ ...prev, messages: prev.messages.map(m => m.id === placeholderId ? { ...m, isError: true } : m) }));
      setConvs(prev => prev.map(c => ({ ...c, messages: c.messages.map(m => m.id === placeholderId ? { ...m, isError: true } : m) })));
    } finally {
      setIsLoading(false);
      abortRef.current = null;
    }
  }

  // ── Public send actions ───────────────────────────────────────────────────
  async function sendMessage(content: string, opts?: SendMessageOpts) {
    const isNew = !convs.find(c => c.id === current.id);
    return _doSend(content, current, modelId, isNew, opts);
  }

  async function regenerateResponse(altModelId?: string) {
    if (isLoading) return;
    const msgs = current.messages;
    let lastUserIdx = -1;
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i].role === "user") { lastUserIdx = i; break; }
    }
    if (lastUserIdx === -1) return;

    const lastUserContent = msgs[lastUserIdx].content;
    const truncated: Conversation = { ...current, messages: msgs.slice(0, lastUserIdx) };
    const targetModelId = altModelId ?? modelId;
    if (altModelId) setModelId(altModelId);

    setCurrent(truncated);
    setConvs(prev => prev.map(c => c.id === truncated.id ? truncated : c));
    return _doSend(lastUserContent, truncated, targetModelId, false);
  }

  async function editAndResend(messageId: string, newContent: string) {
    if (isLoading) return;
    const msgs = current.messages;
    const idx = msgs.findIndex(m => m.id === messageId);
    if (idx === -1) return;

    const truncated: Conversation = { ...current, messages: msgs.slice(0, idx) };
    setCurrent(truncated);
    setConvs(prev => prev.map(c => c.id === truncated.id ? truncated : c));
    return _doSend(newContent, truncated, modelId, false);
  }

  // ── Compare mode ──────────────────────────────────────────────────────────
  async function sendCompareMessage(content: string, opts?: SendMessageOpts) {
    const entry: CompareEntry = { id: crypto.randomUUID(), userContent: content };
    const snapshot = compareEntries;
    setCompareEntries(prev => [...prev, entry]);
    setIsLoading(true);

    abortRef.current = new AbortController();
    const signal = abortRef.current.signal;

    function buildHistory(entries: CompareEntry[], side: "A" | "B") {
      return entries.flatMap(e => {
        const msgs: Array<{ role: string; content: string }> = [{ role: "user", content: e.userContent }];
        const r = side === "A" ? e.responseA : e.responseB;
        if (r) msgs.push({ role: "assistant", content: r });
        return msgs;
      });
    }

    const prevA = snapshot.flatMap(e => [
      { id: crypto.randomUUID(), role: "user"      as const, content: e.userContent, timestamp: 0 },
      ...(e.responseA ? [{ id: crypto.randomUUID(), role: "assistant" as const, content: e.responseA, timestamp: 0 }] : []),
    ]);
    const prevB = snapshot.flatMap(e => [
      { id: crypto.randomUUID(), role: "user"      as const, content: e.userContent, timestamp: 0 },
      ...(e.responseB ? [{ id: crypto.randomUUID(), role: "assistant" as const, content: e.responseB, timestamp: 0 }] : []),
    ]);

    const [{ apiMessages: msgsA }, { apiMessages: msgsB }] = await Promise.all([
      buildApiMessages(content, prevA, opts, current.systemPrompt),
      buildApiMessages(content, prevB, opts, current.systemPrompt),
    ]);

    const histA = [...buildHistory(snapshot, "A"), { role: "user", content: msgsA[msgsA.length - 1].content }];
    const histB = [...buildHistory(snapshot, "B"), { role: "user", content: msgsB[msgsB.length - 1].content }];
    const sysA  = msgsA.filter(m => m.role === "system");
    const sysB  = msgsB.filter(m => m.role === "system");

    const [resA, resB] = await Promise.allSettled([
      callApi(modelId,        [...sysA, ...histA], temperature, signal),
      callApi(compareModelId, [...sysB, ...histB], temperature, signal),
    ]);

    setCompareEntries(prev =>
      prev.map(e => e.id !== entry.id ? e : {
        ...e,
        responseA: resA.status === "fulfilled" ? resA.value : undefined,
        isErrorA:  resA.status === "rejected"  && (resA.reason as Error)?.name !== "AbortError",
        responseB: resB.status === "fulfilled" ? resB.value : undefined,
        isErrorB:  resB.status === "rejected"  && (resB.reason as Error)?.name !== "AbortError",
      })
    );

    if (resA.status === "fulfilled") bumpStats(modelId);
    if (resB.status === "fulfilled") bumpStats(compareModelId);
    setIsLoading(false);
    abortRef.current = null;
  }

  // ── Context value ─────────────────────────────────────────────────────────
  return (
    <ChatContext.Provider value={{
      modelId, setModelId,
      allModels, customModels, addCustomModel, removeCustomModel,
      conversations: convs, currentConversation: current, isLoading,
      createConversation, setCurrentConversation, clearConversations,
      sendMessage, regenerateResponse, editAndResend,
      renameConversation, togglePin, updateSystemPrompt, stopGeneration,
      shareConversation, unshareConversation, syncStatus,
      sidebarOpen, toggleSidebar,
      temperature, setTemperature,
      webSearchEnabled, setWebSearchEnabled,
      compareMode, setCompareMode, compareModelId, setCompareModelId,
      compareEntries, sendCompareMessage,
      usageStats, resetStats,
    }}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChatContext() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChatContext must be inside ChatProvider");
  return ctx;
}
