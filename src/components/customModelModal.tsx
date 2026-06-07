"use client";
import { useState } from "react";
import { X, Plus } from "lucide-react";
import { useChatContext } from "@/context/chatContext";
import { Provider } from "@/lib/models";

interface Props { onClose: () => void }

const PROVIDER_HINTS: Record<string, string> = {
  groq:       "e.g. llama-3.3-70b-versatile",
  openrouter: "e.g. mistralai/mistral-7b-instruct:free",
  custom:     "e.g. gpt-4o or your model's ID",
};

export function CustomModelModal({ onClose }: Props) {
  const { addCustomModel } = useChatContext();
  const [name,     setName]     = useState("");
  const [provider, setProvider] = useState<Provider>("groq");
  const [modelId,  setModelId]  = useState("");
  const [desc,     setDesc]     = useState("");
  const [apiKey,   setApiKey]   = useState("");
  const [baseUrl,  setBaseUrl]  = useState("");
  const [error,    setError]    = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim())    return setError("Display name is required");
    if (!modelId.trim()) return setError("Model ID is required");
    if (provider === "custom" && !baseUrl.trim()) return setError("Base URL is required for custom provider");
    if (provider === "custom" && !apiKey.trim())  return setError("API Key is required for custom provider");

    addCustomModel({
      displayName:  name.trim(),
      provider,
      apiModelId:   modelId.trim(),
      description:  desc.trim() || `Custom ${provider} model`,
      ...(provider === "custom" && { customApiKey: apiKey.trim(), customBaseUrl: baseUrl.trim() }),
    });
    onClose();
  }

  const inputClass = "w-full px-3 py-2 rounded-lg text-sm focus:outline-none transition-colors";
  const inputStyle = {
    backgroundColor: "var(--c-input-bg)",
    border: "1px solid var(--c-input-border)",
    color: "var(--c-text)",
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div
        className="w-full max-w-md rounded-2xl overflow-hidden shadow-2xl"
        style={{ backgroundColor: "var(--c-bg)", border: "1px solid var(--c-border)" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: "var(--c-border)" }}>
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4" style={{ color: "var(--c-accent)" }} />
            <h2 className="font-semibold text-sm" style={{ color: "var(--c-text)" }}>Add Custom Model</h2>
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

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-5 py-4 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium" style={{ color: "var(--c-muted)" }}>Display Name *</label>
            <input
              className={inputClass}
              style={inputStyle}
              placeholder="My Custom Model"
              value={name}
              onChange={e => setName(e.target.value)}
              onFocus={e => (e.target.style.borderColor = "var(--c-input-focus)")}
              onBlur={e  => (e.target.style.borderColor = "var(--c-input-border)")}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium" style={{ color: "var(--c-muted)" }}>Provider *</label>
            <select
              className={inputClass}
              style={inputStyle}
              value={provider}
              onChange={e => setProvider(e.target.value as Provider)}
            >
              <option value="groq">Groq (uses your GROQ_API_KEY)</option>
              <option value="openrouter">OpenRouter (uses your OPENROUTER_API_KEY)</option>
              <option value="custom">Custom (any OpenAI-compatible API)</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium" style={{ color: "var(--c-muted)" }}>Model ID *</label>
            <input
              className={inputClass}
              style={inputStyle}
              placeholder={PROVIDER_HINTS[provider]}
              value={modelId}
              onChange={e => setModelId(e.target.value)}
              onFocus={e => (e.target.style.borderColor = "var(--c-input-focus)")}
              onBlur={e  => (e.target.style.borderColor = "var(--c-input-border)")}
            />
            <p className="text-[11px]" style={{ color: "var(--c-muted)" }}>
              The exact model string sent to the API
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium" style={{ color: "var(--c-muted)" }}>Description</label>
            <input
              className={inputClass}
              style={inputStyle}
              placeholder="Optional description"
              value={desc}
              onChange={e => setDesc(e.target.value)}
              onFocus={e => (e.target.style.borderColor = "var(--c-input-focus)")}
              onBlur={e  => (e.target.style.borderColor = "var(--c-input-border)")}
            />
          </div>

          {provider === "custom" && (
            <>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium" style={{ color: "var(--c-muted)" }}>Base URL *</label>
                <input
                  className={inputClass}
                  style={inputStyle}
                  placeholder="https://api.example.com/v1"
                  value={baseUrl}
                  onChange={e => setBaseUrl(e.target.value)}
                  onFocus={e => (e.target.style.borderColor = "var(--c-input-focus)")}
                  onBlur={e  => (e.target.style.borderColor = "var(--c-input-border)")}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium" style={{ color: "var(--c-muted)" }}>API Key *</label>
                <input
                  type="password"
                  className={inputClass}
                  style={inputStyle}
                  placeholder="sk-..."
                  value={apiKey}
                  onChange={e => setApiKey(e.target.value)}
                  onFocus={e => (e.target.style.borderColor = "var(--c-input-focus)")}
                  onBlur={e  => (e.target.style.borderColor = "var(--c-input-border)")}
                />
              </div>
            </>
          )}

          {error && (
            <p className="text-xs text-red-400 px-1">{error}</p>
          )}

          {/* Buttons */}
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 rounded-lg text-sm transition-colors"
              style={{ backgroundColor: "var(--c-surface)", color: "var(--c-muted)", border: "1px solid var(--c-border)" }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-hover)"}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-surface)"}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2 rounded-lg text-sm font-medium text-white transition-colors"
              style={{ backgroundColor: "var(--c-accent)" }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-accent-h)"}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = "var(--c-accent)"}
            >
              Add Model
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
