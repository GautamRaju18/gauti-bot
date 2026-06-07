"use client";
import { useState, useEffect } from "react";

export interface Prompt {
  id: string;
  title: string;
  content: string;
  createdAt: number;
}

const STORAGE_KEY = "gb-prompt-library";

export function usePrompts() {
  const [prompts, setPrompts] = useState<Prompt[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setPrompts(JSON.parse(saved));
    } catch {}
  }, []);

  function persist(updated: Prompt[]) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(updated)); } catch {}
    setPrompts(updated);
  }

  function save(title: string, content: string): Prompt {
    const prompt: Prompt = {
      id: crypto.randomUUID(),
      title: title.trim() || content.slice(0, 50).trim(),
      content: content.trim(),
      createdAt: Date.now(),
    };
    persist([prompt, ...prompts]);
    return prompt;
  }

  function remove(id: string) {
    persist(prompts.filter(p => p.id !== id));
  }

  return { prompts, save, remove };
}
