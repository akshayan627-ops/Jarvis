import fs from "fs";
import path from "path";

export interface SettingsData {
  [key: string]: string;
}

const SETTINGS_FILE = path.join(process.cwd(), "data", "settings.json");

function ensureDataDir() {
  const dir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

export function readSettings(): SettingsData {
  ensureDataDir();
  try {
    return JSON.parse(fs.readFileSync(SETTINGS_FILE, "utf-8"));
  } catch {
    return {};
  }
}

export function writeSettings(data: SettingsData) {
  ensureDataDir();
  const current = readSettings();
  const merged = { ...current, ...data };
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(merged, null, 2));
}

// Convert UPPER_SNAKE_CASE to camelCase
function toCamelCase(str: string): string {
  return str.toLowerCase().replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

// Convert camelCase to UPPER_SNAKE_CASE
function toSnakeCase(str: string): string {
  return str.replace(/[A-Z]/g, (letter) => `_${letter}`).toUpperCase();
}

/**
 * Design Decision #1:
 * getEnvVar() checks data/settings.json FIRST, then process.env.
 * ALL server-side env lookups must use this — never raw process.env.
 */
export function getEnvVar(key: string): string {
  const settings = readSettings();

  // Try direct key match in settings.json
  if (settings[key] && settings[key].trim() !== "") {
    return settings[key].trim();
  }

  // Try camelCase version in settings.json
  const camelKey = toCamelCase(key);
  if (settings[camelKey] && settings[camelKey].trim() !== "") {
    return settings[camelKey].trim();
  }

  // Try UPPER_SNAKE_CASE version in settings.json
  const snakeKey = toSnakeCase(key);
  if (settings[snakeKey] && settings[snakeKey].trim() !== "") {
    return settings[snakeKey].trim();
  }

  // Check process.env
  if (process.env[key] && process.env[key]?.trim() !== "") {
    return process.env[key]!.trim();
  }

  if (process.env[camelKey] && process.env[camelKey]?.trim() !== "") {
    return process.env[camelKey]!.trim();
  }

  if (process.env[snakeKey] && process.env[snakeKey]?.trim() !== "") {
    return process.env[snakeKey]!.trim();
  }

  return "";
}

export function updateEnvFromSettings(settings: SettingsData) {
  const envMap: Record<string, string> = {
    groqApiKey: "GROQ_API_KEY",
    geminiApiKey: "GEMINI_API_KEY",
    tavilyApiKey: "TAVILY_API_KEY",
    databaseUrl: "DATABASE_URL",
    googleSheetsWebhookUrl: "GOOGLE_SHEETS_WEBHOOK_URL",
    ollamaUrl: "OLLAMA_URL",
    ollamaModel: "OLLAMA_MODEL",
    piperExe: "PIPER_EXE",
    piperModel: "PIPER_MODEL",
    browserbaseApiKey: "BROWSERBASE_API_KEY",
    pexelsApiKey: "PEXELS_API_KEY",
    callpilotDashboardUrl: "CALLPILOT_DASHBOARD_URL",
    meetingLinkTemplate: "MEETING_LINK_TEMPLATE",
    aiVideoToolUrl: "AI_VIDEO_TOOL_URL",
    defaultLeadCountry: "DEFAULT_LEAD_COUNTRY",
    defaultLeadRegion: "DEFAULT_LEAD_REGION",
    googleClientId: "GOOGLE_CLIENT_ID",
    googleClientSecret: "GOOGLE_CLIENT_SECRET",
  };

  // Update process.env at runtime
  for (const [settingKey, value] of Object.entries(settings)) {
    if (value !== undefined && value !== null) {
      const envKey = envMap[settingKey] || toSnakeCase(settingKey);
      process.env[envKey] = value;
      process.env[settingKey] = value;
    }
  }

  // Update .env.local file
  updateEnvFile(settings, envMap);
}

function updateEnvFile(settings: SettingsData, envMap: Record<string, string>) {
  const envPath = path.join(process.cwd(), ".env.local");
  let envContent = "";

  try {
    envContent = fs.readFileSync(envPath, "utf-8");
  } catch {
    try {
      const examplePath = path.join(process.cwd(), ".env.example");
      envContent = fs.readFileSync(examplePath, "utf-8");
    } catch {
      envContent = "";
    }
  }

  for (const [settingKey, val] of Object.entries(settings)) {
    if (val !== undefined && val !== null) {
      const envKey = envMap[settingKey] || toSnakeCase(settingKey);
      const regex = new RegExp(`^${envKey}=.*$`, "m");
      if (regex.test(envContent)) {
        envContent = envContent.replace(regex, `${envKey}=${val}`);
      } else {
        envContent += `\n${envKey}=${val}`;
      }
    }
  }

  fs.writeFileSync(envPath, envContent);
}

export function getSettingStatus(): Record<string, { configured: boolean; masked?: string }> {
  const envKeys = [
    "GROQ_API_KEY",
    "GEMINI_API_KEY",
    "TAVILY_API_KEY",
    "DATABASE_URL",
    "GOOGLE_SHEETS_WEBHOOK_URL",
    "OLLAMA_URL",
    "BROWSERBASE_API_KEY",
    "PEXELS_API_KEY",
    "CALLPILOT_DASHBOARD_URL",
    "MEETING_LINK_TEMPLATE",
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
  ];

  const result: Record<string, { configured: boolean; masked?: string }> = {};
  for (const key of envKeys) {
    const value = getEnvVar(key);
    result[key] = {
      configured: !!value,
      masked: value ? (value.length > 8 ? value.slice(0, 4) + "..." + value.slice(-4) : "••••") : undefined,
    };
  }
  return result;
}
