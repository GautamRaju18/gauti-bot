"use client";
import { X, BarChart2, Trash2 } from "lucide-react";
import { useChatContext } from "@/context/chatContext";

interface Props { onClose: () => void }

export function StatsModal({ onClose }: Props) {
  const { usageStats, allModels, resetStats } = useChatContext();

  const entries = Object.entries(usageStats).sort(([, a], [, b]) => b - a);
  const total   = Object.values(usageStats).reduce((s, n) => s + n, 0);
  const max     = entries[0]?.[1] ?? 1;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div
        className="w-full max-w-md rounded-2xl overflow-hidden shadow-2xl"
        style={{ backgroundColor: "var(--c-bg)", border: "1px solid var(--c-border)" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: "var(--c-border)" }}>
          <div className="flex items-center gap-2">
            <BarChart2 className="w-4 h-4" style={{ color: "var(--c-accent)" }} />
            <h2 className="font-semibold text-sm" style={{ color: "var(--c-text)" }}>Model Usage Stats</h2>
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

        {/* Content */}
        <div className="px-5 py-4">
          {entries.length === 0 ? (
            <p className="text-sm text-center py-8" style={{ color: "var(--c-muted)" }}>
              No messages yet. Start chatting!
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {entries.map(([mId, count]) => {
                const model = allModels.find(m => m.id === mId);
                const pct   = Math.round((count / max) * 100);
                return (
                  <div key={mId}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium" style={{ color: "var(--c-text)" }}>
                        {model?.displayName ?? mId}
                      </span>
                      <span className="text-xs" style={{ color: "var(--c-muted)" }}>
                        {count} {count === 1 ? "message" : "messages"}
                      </span>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: "var(--c-border)" }}>
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: "var(--c-accent)" }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-between px-5 py-3 border-t"
          style={{ borderColor: "var(--c-border)" }}
        >
          <span className="text-xs" style={{ color: "var(--c-muted)" }}>
            {total} total {total === 1 ? "message" : "messages"}
          </span>
          {entries.length > 0 && (
            <button
              onClick={() => { resetStats(); }}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-colors"
              style={{ color: "var(--c-muted)" }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.color = "#f87171";
                (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-hover)";
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.color = "var(--c-muted)";
                (e.currentTarget as HTMLElement).style.backgroundColor = "transparent";
              }}
            >
              <Trash2 className="w-3 h-3" /> Reset
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
