"use client";
import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check, ArrowLeftRight, BarChart2, Plus, Trash2 } from "lucide-react";
import { useChatContext } from "@/context/chatContext";
import { ModelConfig } from "@/lib/models";
import { StatsModal } from "./statsModal";
import { CustomModelModal } from "./customModelModal";

const BADGE_STYLES: Record<string, string> = {
  Popular:   "bg-blue-900/60 text-blue-300",
  Fast:      "bg-green-900/60 text-green-300",
  Reasoning: "bg-purple-900/60 text-purple-300",
  New:       "bg-amber-900/60 text-amber-300",
};

// ── Reusable model dropdown ──────────────────────────────────────────────────
function ModelDropdown({
  value,
  onChange,
  models,
  exclude,
}: {
  value: string;
  onChange: (id: string) => void;
  models: ModelConfig[];
  exclude?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = models.find(m => m.id === value);
  const available = exclude ? models.filter(m => m.id !== exclude) : models;

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const { removeCustomModel, customModels } = useChatContext();
  const isCustom = (id: string) => customModels.some(m => m.id === id);

  const groups = [
    { label: "Groq — Free & Fast",      items: available.filter(m => m.provider === "groq") },
    { label: "OpenRouter — Free Models", items: available.filter(m => m.provider === "openrouter") },
    { label: "Custom Models",            items: available.filter(m => m.provider === "custom") },
  ].filter(g => g.items.length > 0);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm transition-colors"
        style={{ backgroundColor: "var(--c-surface)", borderColor: "var(--c-border)", color: "var(--c-text)" }}
        onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-hover)"}
        onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-surface)"}
      >
        <span className="font-medium max-w-[140px] truncate">{current?.displayName ?? value}</span>
        {current?.badge && (
          <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium shrink-0 ${BADGE_STYLES[current.badge] ?? ""}`}>
            {current.badge}
          </span>
        )}
        <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
                     style={{ color: "var(--c-muted)" }} />
      </button>

      {open && (
        <div
          className="absolute top-full left-0 mt-1.5 w-72 rounded-xl shadow-2xl z-50 overflow-hidden border"
          style={{ backgroundColor: "var(--c-bg)", borderColor: "var(--c-border)" }}
        >
          {groups.map(group => (
            <div key={group.label}>
              <div
                className="px-3 py-2 text-[10px] font-semibold tracking-widest uppercase border-b"
                style={{ backgroundColor: "var(--c-sidebar)", borderColor: "var(--c-border)", color: "var(--c-muted)" }}
              >
                {group.label}
              </div>
              {group.items.map(m => (
                <button
                  key={m.id}
                  onClick={() => { onChange(m.id); setOpen(false); }}
                  className="w-full text-left px-3 py-2.5 flex items-start gap-3 transition-colors group"
                  style={{ backgroundColor: m.id === value ? "var(--c-surface)" : "transparent" }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-hover)"}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = m.id === value ? "var(--c-surface)" : "transparent"}
                >
                  <Check className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "var(--c-accent)", opacity: m.id === value ? 1 : 0 }} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium" style={{ color: "var(--c-text)" }}>{m.displayName}</span>
                      {m.badge && (
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${BADGE_STYLES[m.badge] ?? ""}`}>
                          {m.badge}
                        </span>
                      )}
                      {m.contextLength && (
                        <span className="text-[10px]" style={{ color: "var(--c-muted)" }}>
                          {m.contextLength >= 1000 ? `${Math.round(m.contextLength / 1000)}k ctx` : `${m.contextLength} ctx`}
                        </span>
                      )}
                    </div>
                    <p className="text-xs mt-0.5 truncate" style={{ color: "var(--c-muted)" }}>{m.description}</p>
                  </div>
                  {isCustom(m.id) && (
                    <button
                      onClick={ev => { ev.stopPropagation(); removeCustomModel(m.id); }}
                      className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:text-red-400"
                      title="Remove custom model"
                      style={{ color: "var(--c-muted)" }}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Main ModelSelector bar ───────────────────────────────────────────────────
export function ModelSelector() {
  const {
    modelId, setModelId,
    allModels,
    temperature, setTemperature,
    compareMode, setCompareMode,
    compareModelId, setCompareModelId,
    currentConversation,
    usageStats,
  } = useChatContext();

  const [showStats,    setShowStats]    = useState(false);
  const [showAddModel, setShowAddModel] = useState(false);

  // Context length indicator
  const currentModel = allModels.find(m => m.id === modelId);
  const msgs = currentConversation.messages;
  const estimatedTokens = Math.ceil(msgs.reduce((s, m) => s + m.content.length, 0) / 4);
  const ctxPct = currentModel?.contextLength
    ? Math.min(100, Math.round((estimatedTokens / currentModel.contextLength) * 100))
    : null;
  const ctxColor = ctxPct == null ? "var(--c-accent)"
    : ctxPct > 80 ? "#ef4444"
    : ctxPct > 50 ? "#f59e0b"
    : "var(--c-accent)";
  const ctxLabel = currentModel?.contextLength
    ? `${estimatedTokens >= 1000 ? (estimatedTokens / 1000).toFixed(1) + "k" : estimatedTokens} / ${Math.round(currentModel.contextLength / 1000)}k`
    : null;

  const totalMsgs = Object.values(usageStats).reduce((s, n) => s + n, 0);

  return (
    <>
      <div
        className="border-b flex items-center gap-2 px-4 py-2 flex-wrap"
        style={{ borderColor: "var(--c-border)", backgroundColor: "var(--c-bg)" }}
      >
        {/* ── Model dropdowns ── */}
        <ModelDropdown
          value={modelId}
          onChange={setModelId}
          models={allModels}
          exclude={compareMode ? compareModelId : undefined}
        />

        {/* Compare toggle */}
        <button
          onClick={() => setCompareMode(!compareMode)}
          title={compareMode ? "Exit compare mode" : "Compare two models side-by-side"}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors"
          style={{
            backgroundColor: compareMode ? "var(--c-accent)" : "var(--c-surface)",
            borderColor:     compareMode ? "var(--c-accent)" : "var(--c-border)",
            color:           compareMode ? "#fff" : "var(--c-muted)",
          }}
          onMouseEnter={e => { if (!compareMode) (e.currentTarget as HTMLElement).style.borderColor = "var(--c-muted)"; }}
          onMouseLeave={e => { if (!compareMode) (e.currentTarget as HTMLElement).style.borderColor = "var(--c-border)"; }}
        >
          <ArrowLeftRight className="w-3.5 h-3.5" />
          {compareMode ? "Exit" : "Compare"}
        </button>

        {compareMode && (
          <ModelDropdown
            value={compareModelId}
            onChange={setCompareModelId}
            models={allModels}
            exclude={modelId}
          />
        )}

        {/* ── Spacer ── */}
        <div className="flex-1" />

        {/* ── Temperature slider ── */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px]" style={{ color: "var(--c-muted)" }}>Temp</span>
          <input
            type="range"
            min="0" max="2" step="0.1"
            value={temperature}
            onChange={e => setTemperature(parseFloat(e.target.value))}
            className="w-20 h-1 rounded-full appearance-none cursor-pointer"
            style={{ accentColor: "var(--c-accent)" }}
            title={`Temperature: ${temperature.toFixed(1)} — lower = more precise, higher = more creative`}
          />
          <span className="text-[11px] font-mono w-6 tabular-nums" style={{ color: "var(--c-text)" }}>
            {temperature.toFixed(1)}
          </span>
        </div>

        {/* ── Context indicator ── */}
        {ctxPct !== null && (
          <div
            className="flex items-center gap-1.5 shrink-0"
            title={`Context usage: ${ctxLabel} tokens (~${ctxPct}% full)`}
          >
            <div className="w-14 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "var(--c-border)" }}>
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${Math.max(2, ctxPct)}%`, backgroundColor: ctxColor }}
              />
            </div>
            <span className="text-[10px] tabular-nums" style={{ color: ctxPct > 50 ? ctxColor : "var(--c-muted)" }}>
              {ctxPct}%
            </span>
          </div>
        )}

        {/* ── Stats button ── */}
        <button
          onClick={() => setShowStats(true)}
          title="Model usage stats"
          className="relative flex items-center justify-center w-7 h-7 rounded-lg border transition-colors"
          style={{ backgroundColor: "var(--c-surface)", borderColor: "var(--c-border)", color: "var(--c-muted)" }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-hover)"}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-surface)"}
        >
          <BarChart2 className="w-3.5 h-3.5" />
          {totalMsgs > 0 && (
            <span
              className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full text-[8px] font-bold flex items-center justify-center text-white"
              style={{ backgroundColor: "var(--c-accent)" }}
            >
              {totalMsgs > 99 ? "99" : totalMsgs}
            </span>
          )}
        </button>

        {/* ── Add custom model ── */}
        <button
          onClick={() => setShowAddModel(true)}
          title="Add custom model"
          className="flex items-center justify-center w-7 h-7 rounded-lg border transition-colors"
          style={{ backgroundColor: "var(--c-surface)", borderColor: "var(--c-border)", color: "var(--c-muted)" }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-hover)"}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-surface)"}
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {showStats    && <StatsModal       onClose={() => setShowStats(false)} />}
      {showAddModel && <CustomModelModal onClose={() => setShowAddModel(false)} />}
    </>
  );
}
