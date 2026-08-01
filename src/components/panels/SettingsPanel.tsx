"use client";

import { useState, useEffect } from "react";

interface SettingField {
  key: string;
  label: string;
  description: string;
  placeholder: string;
  type: "text" | "password" | "url";
  envKey: string;
}

const SETTING_FIELDS: SettingField[] = [
  { key: "groqApiKey", label: "Groq API Key", description: "Powers fast AI responses and planning", placeholder: "gsk_...", type: "password", envKey: "GROQ_API_KEY" },
  { key: "geminiApiKey", label: "Gemini API Key", description: "Primary AI provider for reasoning and tool orchestration", placeholder: "AIza...", type: "password", envKey: "GEMINI_API_KEY" },
  { key: "tavilyApiKey", label: "Tavily API Key", description: "Powers live web research and lead discovery", placeholder: "tvly-...", type: "password", envKey: "TAVILY_API_KEY" },
  { key: "databaseUrl", label: "Database URL", description: "PostgreSQL connection for persistent storage", placeholder: "postgres://...", type: "url", envKey: "DATABASE_URL" },
  { key: "googleSheetsWebhookUrl", label: "Google Sheets Webhook", description: "Auto-sync leads to Google Sheets", placeholder: "https://script.google.com/...", type: "url", envKey: "GOOGLE_SHEETS_WEBHOOK_URL" },
  { key: "browserbaseApiKey", label: "Browserbase API Key", description: "Browser automation for posting content", placeholder: "bb_...", type: "password", envKey: "BROWSERBASE_API_KEY" },
  { key: "ollamaUrl", label: "Ollama URL", description: "Local AI fallback (offline mode)", placeholder: "http://localhost:11434", type: "url", envKey: "OLLAMA_URL" },
  { key: "ollamaModel", label: "Ollama Model", description: "Model name for local AI", placeholder: "qwen2.5-coder:7b", type: "text", envKey: "OLLAMA_MODEL" },
  { key: "piperExe", label: "Piper Executable", description: "Path to Piper TTS executable", placeholder: "piper", type: "text", envKey: "PIPER_EXE" },
  { key: "piperModel", label: "Piper Voice Model", description: "Path to Piper .onnx voice model", placeholder: "en_GB-alan-medium.onnx", type: "text", envKey: "PIPER_MODEL" },
  { key: "defaultLeadCountry", label: "Default Lead Country", description: "Default country for lead searches", placeholder: "Canada", type: "text", envKey: "DEFAULT_LEAD_COUNTRY" },
  { key: "defaultLeadRegion", label: "Default Lead Region", description: "Default region for lead searches", placeholder: "Canada", type: "text", envKey: "DEFAULT_LEAD_REGION" },
  { key: "googleClientId", label: "Google Client ID", description: "For Gmail/Calendar OAuth", placeholder: "xxx.apps.googleusercontent.com", type: "text", envKey: "GOOGLE_CLIENT_ID" },
  { key: "googleClientSecret", label: "Google Client Secret", description: "For Gmail/Calendar OAuth", placeholder: "GOCSPX-...", type: "password", envKey: "GOOGLE_CLIENT_SECRET" },
];

export function SettingsPanel() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Record<string, { configured: boolean; masked?: string }>>({});
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await fetch("/api/settings");
        const data = await res.json();
        setSettings(data.settings || {});
        setStatus(data.status || {});
      } catch (error) {
        console.error("Settings error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async () => {
    try {
      const payload: Record<string, string> = {};
      for (const field of SETTING_FIELDS) {
        if (settings[field.key] !== undefined) {
          payload[field.key] = settings[field.key];
        }
      }

      await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error("Save settings error:", error);
    }
  };

  if (loading) return <div className="text-[var(--jarvis-muted)] text-sm">Loading settings...</div>;

  return (
    <div className="space-y-4">
      <div className="text-xs text-[var(--jarvis-muted)] mb-4">
        Add your API keys here. They are saved to .env.local and automatically loaded into Jarvis. You can also edit .env.local directly.
      </div>

      {SETTING_FIELDS.map((field) => {
        const envStatus = status[field.envKey];
        const isConfigured = envStatus?.configured || !!settings[field.key];

        return (
          <div key={field.key} className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-[var(--jarvis-text)]">{field.label}</label>
              {isConfigured && !settings[field.key] && (
                <span className="text-xs text-green-400">✓ In .env.local</span>
              )}
            </div>
            <div className="text-xs text-[var(--jarvis-muted)]">{field.description}</div>
            <input
              type={field.type === "password" ? "password" : "text"}
              placeholder={field.placeholder}
              value={settings[field.key] || ""}
              onChange={(e) => setSettings({ ...settings, [field.key]: e.target.value })}
              className="w-full bg-[var(--jarvis-dark)] border border-[var(--jarvis-border)] rounded px-3 py-1.5 text-sm text-[var(--jarvis-text)] placeholder-[var(--jarvis-muted)] focus:outline-none focus:border-[var(--jarvis-cyan)]"
            />
          </div>
        );
      })}

      <button
        onClick={handleSave}
        className={`w-full py-2.5 rounded-lg text-sm font-medium transition-colors ${
          saved
            ? "bg-green-600 text-white"
            : "bg-[var(--jarvis-cyan)] text-black hover:bg-[var(--jarvis-blue)]"
        }`}
      >
        {saved ? "✓ Saved & Applied!" : "Save All Settings"}
      </button>

      <div className="text-xs text-[var(--jarvis-muted)] mt-4 p-3 bg-[rgba(0,0,0,0.2)] rounded-lg">
        <div className="font-semibold mb-1">💡 Tips:</div>
        <ul className="list-disc pl-4 space-y-1">
          <li>At minimum, add GEMINI_API_KEY or GROQ_API_KEY for AI responses</li>
          <li>Add TAVILY_API_KEY to unlock lead generation and research</li>
          <li>Add DATABASE_URL (PostgreSQL) for persistent storage, or use local file mode</li>
          <li>Settings are saved to .env.local and applied immediately</li>
        </ul>
      </div>
    </div>
  );
}
