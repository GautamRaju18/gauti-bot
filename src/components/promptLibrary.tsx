"use client";
import { useState } from "react";
import { BookOpen, Search, X, Trash2, Plus, Check } from "lucide-react";
import { usePrompts } from "@/hooks/usePrompts";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  /** Called when user clicks a prompt — insert its content into the textarea */
  onSelect: (content: string) => void;
  /** Current textarea value, so user can save it as a new prompt */
  currentInput?: string;
}

export function PromptLibrary({ isOpen, onClose, onSelect, currentInput }: Props) {
  const { prompts, save, remove } = usePrompts();
  const [search, setSearch]           = useState("");
  const [showSaveForm, setShowSave]   = useState(false);
  const [saveTitle, setSaveTitle]     = useState("");
  const [justSavedId, setJustSaved]   = useState<string | null>(null);

  const filtered = prompts.filter(p =>
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    p.content.toLowerCase().includes(search.toLowerCase())
  );

  function handleSave() {
    if (!currentInput?.trim()) return;
    const p = save(saveTitle, currentInput);
    setJustSaved(p.id);
    setShowSave(false);
    setSaveTitle("");
    setTimeout(() => setJustSaved(null), 2000);
  }

  if (!isOpen) return null;

  return (
    /* Backdrop */
    <div className="fixed inset-0 z-40" onClick={onClose}>
      {/* Drawer panel */}
      <div
        className="absolute right-0 top-0 h-full w-80 flex flex-col shadow-2xl border-l"
        style={{ backgroundColor: "var(--c-bg)", borderColor: "var(--c-border)" }}
        onClick={e => e.stopPropagation()}
      >
        {/* ── Header ── */}
        <div
          className="flex items-center justify-between px-4 py-3 border-b"
          style={{ borderColor: "var(--c-border)" }}
        >
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4" style={{ color: "var(--c-accent)" }} />
            <span className="font-semibold text-sm" style={{ color: "var(--c-text)" }}>
              Prompt Library
            </span>
            {prompts.length > 0 && (
              <span
                className="text-[10px] px-1.5 py-0.5 rounded-full font-medium"
                style={{ backgroundColor: "var(--c-surface)", color: "var(--c-muted)" }}
              >
                {prompts.length}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors"
            style={{ color: "var(--c-muted)" }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-hover)"}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = "transparent"}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ── Save current input ── */}
        {currentInput?.trim() && (
          <div className="px-4 py-3 border-b" style={{ borderColor: "var(--c-border)" }}>
            {showSaveForm ? (
              <div className="flex flex-col gap-2">
                <input
                  autoFocus
                  placeholder="Prompt title (optional)…"
                  value={saveTitle}
                  onChange={e => setSaveTitle(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Enter") handleSave();
                    if (e.key === "Escape") setShowSave(false);
                  }}
                  className="w-full px-3 py-1.5 rounded-lg text-sm focus:outline-none"
                  style={{
                    backgroundColor: "var(--c-surface)",
                    border: "1px solid var(--c-border)",
                    color: "var(--c-text)",
                  }}
                  onFocus={e => (e.target.style.borderColor = "var(--c-input-focus)")}
                  onBlur={e  => (e.target.style.borderColor = "var(--c-border)")}
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowSave(false)}
                    className="flex-1 py-1.5 rounded-lg text-xs"
                    style={{
                      backgroundColor: "var(--c-surface)",
                      color: "var(--c-muted)",
                      border: "1px solid var(--c-border)",
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSave}
                    className="flex-1 py-1.5 rounded-lg text-xs font-medium text-white"
                    style={{ backgroundColor: "var(--c-accent)" }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-accent-h)"}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-accent)"}
                  >
                    Save
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setShowSave(true)}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs border transition-colors"
                style={{ borderColor: "var(--c-border)", color: "var(--c-muted)" }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-hover)";
                  (e.currentTarget as HTMLElement).style.color = "var(--c-text)";
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.backgroundColor = "transparent";
                  (e.currentTarget as HTMLElement).style.color = "var(--c-muted)";
                }}
              >
                <Plus className="w-3 h-3" />
                Save current input as prompt
              </button>
            )}
          </div>
        )}

        {/* ── Search ── */}
        <div className="px-4 py-2 border-b" style={{ borderColor: "var(--c-border)" }}>
          <div className="relative">
            <Search
              className="absolute left-2.5 top-2 w-3.5 h-3.5"
              style={{ color: "var(--c-placeholder)" }}
            />
            <input
              placeholder="Search prompts…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-sm rounded-lg focus:outline-none"
              style={{
                backgroundColor: "var(--c-surface)",
                border: "1px solid var(--c-border)",
                color: "var(--c-text)",
              }}
              onFocus={e => (e.target.style.borderColor = "var(--c-input-focus)")}
              onBlur={e  => (e.target.style.borderColor = "var(--c-border)")}
            />
          </div>
        </div>

        {/* ── Prompt list ── */}
        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <BookOpen
                className="w-8 h-8 mx-auto mb-3 opacity-25"
                style={{ color: "var(--c-muted)" }}
              />
              <p className="text-sm" style={{ color: "var(--c-muted)" }}>
                {search ? "No prompts match your search" : "No saved prompts yet"}
              </p>
              {!search && (
                <p className="text-xs mt-1" style={{ color: "var(--c-muted)" }}>
                  Type something in the chat input and save it here
                </p>
              )}
            </div>
          ) : (
            filtered.map(p => (
              <div
                key={p.id}
                className="group border-b"
                style={{ borderColor: "var(--c-border)" }}
              >
                <div className="flex items-start gap-2 px-4 py-3">
                  <button
                    onClick={() => { onSelect(p.content); onClose(); }}
                    className="flex-1 text-left"
                    onMouseEnter={e => (e.currentTarget.parentElement as HTMLElement).style.backgroundColor = "var(--c-hover)"}
                    onMouseLeave={e => (e.currentTarget.parentElement as HTMLElement).style.backgroundColor = "transparent"}
                  >
                    <p
                      className="text-sm font-medium truncate"
                      style={{ color: justSavedId === p.id ? "var(--c-accent)" : "var(--c-text)" }}
                    >
                      {justSavedId === p.id ? (
                        <span className="flex items-center gap-1">
                          <Check className="w-3 h-3" /> Saved!
                        </span>
                      ) : (
                        p.title
                      )}
                    </p>
                    <p
                      className="text-xs mt-0.5 line-clamp-2"
                      style={{ color: "var(--c-muted)" }}
                    >
                      {p.content}
                    </p>
                  </button>
                  <button
                    onClick={() => remove(p.id)}
                    title="Delete prompt"
                    className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded mt-0.5"
                    style={{ color: "var(--c-muted)" }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "#f87171"}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "var(--c-muted)"}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer hint */}
        <div className="px-4 py-2 border-t" style={{ borderColor: "var(--c-border)" }}>
          <p className="text-[10px] text-center" style={{ color: "var(--c-muted)" }}>
            Prompts saved to this browser · Sign in to sync across devices
          </p>
        </div>
      </div>
    </div>
  );
}
