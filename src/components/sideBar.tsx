"use client";
import { useState, useRef, type RefObject } from "react";
import { Plus, Search, Trash2, MessageSquare, Sparkles, Pin, PinOff, Pencil, X } from "lucide-react";
import { useChatContext, type Conversation } from "@/context/chatContext";
import { getModel, type ModelConfig } from "@/lib/models";
import { ThemeSelector } from "./themeSelector";
import { AuthButton } from "./authButton";

// ── Conversation list item ────────────────────────────────────────────────────
// IMPORTANT: defined OUTSIDE Sidebar. Defining it inside the component body
// would create a brand-new function (and thus a brand-new component type) on
// every render — and since typing into the rename input changes state on every
// keystroke, React would unmount/remount the <input> each time, dropping focus
// after a single character.
function ConvItem({
  conv,
  isActive,
  isEditing,
  model,
  editTitle,
  setEditTitle,
  editInputRef,
  commitRename,
  cancelRename,
  startRename,
  setCurrentConversation,
  togglePin,
}: {
  conv: Conversation;
  isActive: boolean;
  isEditing: boolean;
  model: ModelConfig | undefined;
  editTitle: string;
  setEditTitle: (title: string) => void;
  editInputRef: RefObject<HTMLInputElement | null>;
  commitRename: () => void;
  cancelRename: () => void;
  startRename: (id: string, title: string) => void;
  setCurrentConversation: (id: string) => void;
  togglePin: (id: string) => void;
}) {
  return (
    <div
      className="group relative flex items-start w-full rounded-lg mb-0.5 transition-colors"
      style={{
        backgroundColor: isActive ? "var(--c-surface)" : "transparent",
      }}
    >
      {/* Main click area */}
      <button
        onClick={() => !isEditing && setCurrentConversation(conv.id)}
        onDoubleClick={() => startRename(conv.id, conv.title)}
        className="flex-1 min-w-0 text-left px-3 py-2 rounded-lg"
        style={{ color: isActive ? "var(--c-text)" : "var(--c-muted)" }}
        onMouseEnter={e => {
          if (!isActive) {
            (e.currentTarget.closest(".group") as HTMLElement).style.backgroundColor = "var(--c-hover)";
            (e.currentTarget as HTMLElement).style.color = "var(--c-text)";
          }
        }}
        onMouseLeave={e => {
          if (!isActive) {
            (e.currentTarget.closest(".group") as HTMLElement).style.backgroundColor = "transparent";
            (e.currentTarget as HTMLElement).style.color = "var(--c-muted)";
          }
        }}
      >
        <div className="flex items-center gap-2 pr-10">
          {conv.pinned
            ? <Pin className="w-3 h-3 shrink-0 opacity-60" style={{ color: "var(--c-accent)" }} />
            : <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-50" />
          }

          {isEditing ? (
            <input
              ref={editInputRef}
              value={editTitle}
              onChange={e => setEditTitle(e.target.value)}
              onBlur={commitRename}
              onKeyDown={e => {
                if (e.key === "Enter") commitRename();
                if (e.key === "Escape") cancelRename();
              }}
              onClick={e => e.stopPropagation()}
              className="flex-1 min-w-0 text-sm bg-transparent border-none outline-none"
              style={{ color: "var(--c-text)" }}
            />
          ) : (
            <span className="text-sm truncate">{conv.title}</span>
          )}
        </div>
        {model && (
          <p className="text-[10px] ml-5 mt-0.5 truncate" style={{ color: "var(--c-muted)" }}>
            {model.displayName}
          </p>
        )}
      </button>

      {/* Action buttons — shown on hover */}
      {!isEditing && (
        <div
          className="absolute right-1 top-1.5 hidden group-hover:flex items-center gap-0.5"
        >
          <button
            onClick={e => { e.stopPropagation(); startRename(conv.id, conv.title); }}
            title="Rename"
            className="w-5 h-5 flex items-center justify-center rounded opacity-60 hover:opacity-100 transition-opacity"
            style={{ color: "var(--c-muted)" }}
          >
            <Pencil className="w-3 h-3" />
          </button>
          <button
            onClick={e => { e.stopPropagation(); togglePin(conv.id); }}
            title={conv.pinned ? "Unpin" : "Pin to top"}
            className="w-5 h-5 flex items-center justify-center rounded opacity-60 hover:opacity-100 transition-opacity"
            style={{ color: conv.pinned ? "var(--c-accent)" : "var(--c-muted)" }}
          >
            {conv.pinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
          </button>
        </div>
      )}
    </div>
  );
}

export function Sidebar() {
  const {
    conversations,
    currentConversation,
    setCurrentConversation,
    createConversation,
    clearConversations,
    renameConversation,
    togglePin,
    customModels,
    sidebarOpen,
    toggleSidebar,
  } = useChatContext();

  const [query,       setQuery]       = useState("");
  const [editingId,   setEditingId]   = useState<string | null>(null);
  const [editTitle,   setEditTitle]   = useState("");
  const editInputRef = useRef<HTMLInputElement>(null);

  // Sort: pinned first, then by order
  const filtered = conversations
    .filter(c => c.title.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

  const pinned   = filtered.filter(c => c.pinned);
  const unpinned = filtered.filter(c => !c.pinned);

  function startRename(id: string, title: string) {
    setEditingId(id);
    setEditTitle(title);
    setTimeout(() => editInputRef.current?.select(), 30);
  }

  function commitRename() {
    if (editingId) renameConversation(editingId, editTitle);
    setEditingId(null);
  }

  function cancelRename() {
    setEditingId(null);
  }

  function renderConvItem(conv: typeof conversations[0]) {
    return (
      <ConvItem
        key={conv.id}
        conv={conv}
        isActive={conv.id === currentConversation.id}
        isEditing={editingId === conv.id}
        model={getModel(conv.modelId, customModels)}
        editTitle={editTitle}
        setEditTitle={setEditTitle}
        editInputRef={editInputRef}
        commitRename={commitRename}
        cancelRename={cancelRename}
        startRename={startRename}
        setCurrentConversation={setCurrentConversation}
        togglePin={togglePin}
      />
    );
  }

  if (!sidebarOpen) return null;

  return (
    <>
      {/* Mobile backdrop */}
      <div
        className="fixed inset-0 z-30 md:hidden"
        style={{ backgroundColor: "rgba(0,0,0,0.4)" }}
        onClick={toggleSidebar}
      />

      <div
        className="w-60 shrink-0 border-r flex flex-col fixed md:relative inset-y-0 left-0 z-40 md:z-auto"
        style={{ backgroundColor: "var(--c-sidebar)", borderColor: "var(--c-border)" }}
      >
      {/* ── Logo row ── */}
      <div className="p-4 flex items-center justify-between border-b" style={{ borderColor: "var(--c-border)" }}>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ backgroundColor: "var(--c-accent)" }}>
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="font-semibold tracking-tight" style={{ color: "var(--c-text)" }}>GautiBot</span>
        </div>
        <div className="flex items-center gap-1">
          <AuthButton />
          <button
            onClick={createConversation}
            title="New chat (Ctrl+K)"
            className="w-7 h-7 flex items-center justify-center rounded-md transition-colors"
            style={{ color: "var(--c-muted)" }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.color = "var(--c-text)";
              (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-hover)";
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.color = "var(--c-muted)";
              (e.currentTarget as HTMLElement).style.backgroundColor = "transparent";
            }}
          >
            <Plus className="w-4 h-4" />
          </button>
          {/* Close sidebar (mobile) */}
          <button
            onClick={toggleSidebar}
            title="Close sidebar"
            className="w-7 h-7 flex items-center justify-center rounded-md transition-colors md:hidden"
            style={{ color: "var(--c-muted)" }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = "var(--c-text)"; (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-hover)"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "var(--c-muted)"; (e.currentTarget as HTMLElement).style.backgroundColor = "transparent"; }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ── Search ── */}
      <div className="p-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-2 w-3.5 h-3.5" style={{ color: "var(--c-placeholder)" }} />
          <input
            type="text"
            placeholder="Search chats…"
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-sm rounded-lg focus:outline-none transition-colors"
            style={{
              backgroundColor: "var(--c-input-bg)",
              border: "1px solid var(--c-input-border)",
              color: "var(--c-text)",
            }}
            onFocus={e => (e.target.style.borderColor = "var(--c-input-focus)")}
            onBlur={e  => (e.target.style.borderColor = "var(--c-input-border)")}
          />
        </div>
      </div>

      {/* ── Conversation list ── */}
      <div className="flex-1 overflow-y-auto px-2 pb-2">
        {filtered.length === 0 && (
          <p className="text-xs text-center mt-8 px-4" style={{ color: "var(--c-muted)" }}>
            {query ? "No matches found" : "No chats yet — start one!"}
          </p>
        )}

        {/* Pinned section */}
        {pinned.length > 0 && (
          <>
            <p className="text-[10px] uppercase tracking-wider px-2 py-1.5 font-medium" style={{ color: "var(--c-muted)" }}>
              Pinned
            </p>
            {pinned.map(renderConvItem)}
            {unpinned.length > 0 && (
              <div className="my-1.5 border-t" style={{ borderColor: "var(--c-border)" }} />
            )}
          </>
        )}

        {/* Rest of chats */}
        {unpinned.map(renderConvItem)}
      </div>

      {/* ── Theme picker ── */}
      <ThemeSelector />

      {/* ── Footer ── */}
      <div className="p-2">
        <button
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors"
          style={{ color: "var(--c-muted)" }}
          onClick={clearConversations}
          onMouseEnter={e => {
            (e.currentTarget as HTMLElement).style.color = "#f87171";
            (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-hover)";
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLElement).style.color = "var(--c-muted)";
            (e.currentTarget as HTMLElement).style.backgroundColor = "transparent";
          }}
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear all chats
        </button>
      </div>
    </div>   {/* end sidebar panel */}
    </>
  );
}
