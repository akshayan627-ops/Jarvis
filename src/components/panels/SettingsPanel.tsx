"use client";

import { useState, useEffect } from "react";

interface SettingField {
  key: string;
  label: string;
  description: string;
  placeholder: string;
  type: "text" | "password" | "url";
  envKey: string;
  category: "ai" | "business" | "integrations" | "voice";
}

const SETTING_FIELDS: SettingField[] = [
  // AI Keys
  { key: "groqApiKey", label: "Groq API Key (Primary & Speech)", description: "Powers fast LLM responses & Whisper STT", placeholder: "gsk_...", type: "password", envKey: "GROQ_API_KEY", category: "ai" },
  { key: "geminiApiKey", label: "Gemini API Key (Smart Fallback)", description: "Secondary AI provider for complex reasoning", placeholder: "AIza...", type: "password", envKey: "GEMINI_API_KEY", category: "ai" },
  { key: "ollamaUrl", label: "Ollama URL (Offline Mode)", description: "Local LLM server endpoint", placeholder: "http://localhost:11434", type: "url", envKey: "OLLAMA_URL", category: "ai" },
  { key: "ollamaModel", label: "Ollama Model", description: "Model name for local LLM fallback", placeholder: "qwen2.5-coder:7b", type: "text", envKey: "OLLAMA_MODEL", category: "ai" },

  // Business Automation & Deals
  { key: "tavilyApiKey", label: "Tavily API Key (Leads & Research)", description: "Discovers local service businesses and searches web", placeholder: "tvly-...", type: "password", envKey: "TAVILY_API_KEY", category: "business" },
  { key: "callpilotDashboardUrl", label: "CallPilotAI Dashboard URL", description: "Demo URL sent to interested reception leads", placeholder: "https://callpilot.ai/demo", type: "url", envKey: "CALLPILOT_DASHBOARD_URL", category: "business" },
  { key: "meetingLinkTemplate", label: "Meeting Link Template", description: "Template for demo bookings ({id} placeholder)", placeholder: "https://meet.google.com/callpilot-{id}", type: "text", envKey: "MEETING_LINK_TEMPLATE", category: "business" },
  { key: "pexelsApiKey", label: "Pexels API Key (Stock Footage)", description: "Stock video footage search for video generation", placeholder: "Pexels Key...", type: "password", envKey: "PEXELS_API_KEY", category: "business" },
  { key: "aiVideoToolUrl", label: "AI Video Tool URL", description: "URL for video creation tool (Runway/HeyGen)", placeholder: "https://app.heygen.com", type: "url", envKey: "AI_VIDEO_TOOL_URL", category: "business" },
  { key: "defaultLeadCountry", label: "Default Lead Country", description: "Default country for lead searches", placeholder: "Canada", type: "text", envKey: "DEFAULT_LEAD_COUNTRY", category: "business" },
  { key: "defaultLeadRegion", label: "Default Lead Region", description: "Default region/province for lead searches", placeholder: "Canada", type: "text", envKey: "DEFAULT_LEAD_REGION", category: "business" },

  // Integrations & Database
  { key: "googleClientId", label: "Google Client ID", description: "Google OAuth 2.0 Client ID for Sheets/Gmail", placeholder: "xxx.apps.googleusercontent.com", type: "text", envKey: "GOOGLE_CLIENT_ID", category: "integrations" },
  { key: "googleClientSecret", label: "Google Client Secret", description: "Google OAuth 2.0 Client Secret", placeholder: "GOCSPX-...", type: "password", envKey: "GOOGLE_CLIENT_SECRET", category: "integrations" },
  { key: "googleSheetsWebhookUrl", label: "Google Sheets Webhook", description: "Auto-syncs leads and deals to Google Sheets", placeholder: "https://script.google.com/...", type: "url", envKey: "GOOGLE_SHEETS_WEBHOOK_URL", category: "integrations" },
  { key: "databaseUrl", label: "Database URL (Optional)", description: "PostgreSQL connection string (Drizzle ORM)", placeholder: "postgres://...", type: "url", envKey: "DATABASE_URL", category: "integrations" },
  { key: "browserbaseApiKey", label: "Browserbase API Key", description: "Browser automation for posting content", placeholder: "bb_...", type: "password", envKey: "BROWSERBASE_API_KEY", category: "integrations" },

  // Voice & TTS
  { key: "piperExe", label: "Piper Executable Path", description: "Path to local Piper TTS binary", placeholder: "piper", type: "text", envKey: "PIPER_EXE", category: "voice" },
  { key: "piperModel", label: "Piper Voice Model", description: "Path to Piper .onnx model file", placeholder: "en_GB-alan-medium.onnx", type: "text", envKey: "PIPER_MODEL", category: "voice" },
];

export function SettingsPanel() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Record<string, { configured: boolean; masked?: string }>>({});
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [googleConnected, setGoogleConnected] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await fetch("/api/settings");
        const data = await res.json();
        setSettings(data.settings || {});
        setStatus(data.status || {});

        const gRes = await fetch("/api/integrations/google");
        const gData = await gRes.json();
        setGoogleConnected(gData.connected);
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

      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const updated = await res.json();
        if (updated.status) setStatus(updated.status);
      }

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error("Save settings error:", error);
    }
  };

  if (loading) return <div className="text-[var(--jarvis-muted)] text-sm p-4">Loading settings...</div>;

  const renderCategory = (category: SettingField["category"], title: string, icon: string) => {
    const fields = SETTING_FIELDS.filter((f) => f.category === category);
    return (
      <div className="space-y-3 mb-6">
        <div className="text-xs font-bold text-[var(--jarvis-cyan)] uppercase tracking-wider flex items-center gap-1.5 border-b border-[var(--jarvis-border)] pb-1">
          <span>{icon}</span> {title}
        </div>
        {fields.map((field) => {
          const envStatus = status[field.envKey];
          const isConfigured = envStatus?.configured || !!settings[field.key];

          return (
            <div key={field.key} className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[var(--jarvis-text)]">{field.label}</label>
                {isConfigured && (
                  <span className="text-[10px] text-emerald-400 font-mono">
                    ✓ Connected {envStatus?.masked ? `(${envStatus.masked})` : ""}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[var(--jarvis-muted)]">{field.description}</div>
              <input
                type={field.type === "password" ? "password" : "text"}
                placeholder={field.placeholder}
                value={settings[field.key] || ""}
                onChange={(e) => setSettings({ ...settings, [field.key]: e.target.value })}
                className="w-full bg-[var(--jarvis-dark)] border border-[var(--jarvis-border)] rounded px-3 py-1.5 text-xs text-[var(--jarvis-text)] placeholder-[var(--jarvis-muted)] focus:outline-none focus:border-[var(--jarvis-cyan)] font-mono transition-colors"
              />
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-4 max-h-[80vh] overflow-y-auto pr-1">
      {/* Google OAuth Section */}
      <div className="p-3 bg-gradient-to-r from-blue-950/40 to-indigo-950/40 border border-blue-900/40 rounded-xl mb-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" className="text-blue-400">
              <path d="M12.545,10.239v3.821h5.445c-0.712,2.315-2.647,3.972-5.445,3.972c-3.332,0-6.033-2.701-6.033-6.032s2.701-6.032,6.033-6.032c1.498,0,2.866,0.549,3.921,1.453l2.814-2.814C17.503,2.988,15.139,2,12.545,2C7.021,2,2.543,6.477,2.543,12s4.478,10,10.002,10c8.396,0,10.249-7.85,9.426-11.761H12.545z"/>
            </svg>
            <span className="text-xs font-bold text-blue-200">Google Workspace & OAuth</span>
          </div>
          {googleConnected ? (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">✓ Connected</span>
          ) : (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">Not Connected</span>
          )}
        </div>
        <p className="text-[11px] text-[var(--jarvis-muted)] mb-3">
          Connect Google account for Google Sheets sync, Calendar demo booking, and Gmail outreach.
        </p>
        <a
          href="/api/integrations/google/authorize"
          className="inline-flex items-center justify-center w-full py-2 px-3 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors"
        >
          {googleConnected ? "Re-authorize Google OAuth" : "Connect Google Account"}
        </a>
      </div>

      {renderCategory("ai", "AI Models & LLM Router", "🤖")}
      {renderCategory("business", "Business Automation & Deals", "💼")}
      {renderCategory("integrations", "Integrations & Database", "🔌")}
      {renderCategory("voice", "Voice Speech Synthesis (Piper)", "🎙️")}

      <button
        onClick={handleSave}
        className={`w-full py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all sticky bottom-0 z-10 shadow-lg ${
          saved
            ? "bg-emerald-600 text-white"
            : "bg-[var(--jarvis-cyan)] text-black hover:bg-[var(--jarvis-blue)]"
        }`}
      >
        {saved ? "✓ Settings Applied Immediately!" : "Save All Settings"}
      </button>

      <div className="text-[11px] text-[var(--jarvis-muted)] p-3 bg-black/40 rounded-lg border border-[var(--jarvis-border)]">
        <div className="font-bold text-[var(--jarvis-cyan)] mb-1">⚡ Design Decision #1:</div>
        <p>Settings are checked in <code className="text-cyan-300">data/settings.json</code> FIRST, then <code className="text-cyan-300">.env.local</code> and process.env. No app restart required when modifying settings!</p>
      </div>
    </div>
  );
}
