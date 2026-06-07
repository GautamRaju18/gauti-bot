"use client";
import { THEMES, useTheme } from "@/context/themeContext";

export function ThemeSelector() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="px-3 py-3 border-t border-[var(--c-border)]">
      <p className="text-[10px] font-semibold tracking-widest uppercase mb-2.5 text-[var(--c-muted)]">
        Theme
      </p>
      <div className="flex gap-2.5">
        {THEMES.map(t => (
          <button
            key={t.id}
            onClick={() => setTheme(t.id)}
            title={t.label}
            className={`relative w-7 h-7 rounded-full overflow-hidden border-2 transition-all duration-150 hover:scale-110 ${
              theme === t.id
                ? "border-white scale-110 shadow-lg"
                : "border-transparent hover:border-[var(--c-muted)]"
            }`}
            style={{ backgroundColor: t.bg }}
          >
            {/* accent stripe at bottom-third of swatch */}
            <span
              className="absolute bottom-0 left-0 right-0 h-2.5"
              style={{ backgroundColor: t.accent }}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
