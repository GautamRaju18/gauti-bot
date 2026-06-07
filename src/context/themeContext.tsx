"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";

export type ThemeId = "dark" | "light" | "midnight" | "forest" | "sunset";

export const THEMES: { id: ThemeId; label: string; bg: string; accent: string }[] = [
  { id: "dark",     label: "Dark",     bg: "#27272a", accent: "#2563eb" },
  { id: "light",    label: "Light",    bg: "#e5e7eb", accent: "#2563eb" },
  { id: "midnight", label: "Midnight", bg: "#0d1117", accent: "#388bfd" },
  { id: "forest",   label: "Forest",   bg: "#132718", accent: "#059669" },
  { id: "sunset",   label: "Sunset",   bg: "#2d1b35", accent: "#9333ea" },
];

const STORAGE_KEY = "gb-theme";

interface ThemeCtx {
  theme: ThemeId;
  setTheme: (t: ThemeId) => void;
}

const Ctx = createContext<ThemeCtx | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>("dark");

  useEffect(() => {
    const saved = (localStorage.getItem(STORAGE_KEY) ?? "dark") as ThemeId;
    setThemeState(saved);
    document.documentElement.setAttribute("data-theme", saved);
  }, []);

  function setTheme(t: ThemeId) {
    setThemeState(t);
    localStorage.setItem(STORAGE_KEY, t);
    document.documentElement.setAttribute("data-theme", t);
  }

  return <Ctx.Provider value={{ theme, setTheme }}>{children}</Ctx.Provider>;
}

export function useTheme() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useTheme must be inside ThemeProvider");
  return ctx;
}
