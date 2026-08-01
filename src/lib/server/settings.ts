import fs from "fs";
import path from "path";

interface SettingsData {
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
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(data, null, 2));
}

export function updateEnvFromSettings(settings: SettingsData) {
  // Map settings keys to env var names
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
    defaultLeadCountry: "DEFAULT_LEAD_COUNTRY",
    defaultLeadRegion: "DEFAULT_LEAD_REGION",
    googleClientId: "GOOGLE_CLIENT_ID",
    googleClientSecret: "GOOGLE_CLIENT_SECRET",
  };

  // Update process.env at runtime
  for (const [settingKey, envKey] of Object.entries(envMap)) {
    if (settings[settingKey] !== undefined) {
      process.env[envKey] = settings[settingKey];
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
    // Create from example
    try {
      const examplePath = path.join(process.cwd(), ".env.example");
      envContent = fs.readFileSync(examplePath, "utf-8");
    } catch {
      envContent = "";
    }
  }

  for (const [settingKey, envKey] of Object.entries(envMap)) {
    if (settings[settingKey] !== undefined) {
      const value = settings[settingKey];
      const regex = new RegExp(`^${envKey}=.*$`, "m");
      if (regex.test(envContent)) {
        envContent = envContent.replace(regex, `${envKey}=${value}`);
      } else {
        envContent += `\n${envKey}=${value}`;
      }
    }
  }

  fs.writeFileSync(envPath, envContent);
}

export function getSettingStatus(): Record<string, { configured: boolean; masked?: string }> {
  const settings = readSettings();
  const envKeys = [
    "GROQ_API_KEY", "GEMINI_API_KEY", "TAVILY_API_KEY", "DATABASE_URL",
    "GOOGLE_SHEETS_WEBHOOK_URL", "OLLAMA_URL", "BROWSERBASE_API_KEY",
  ];

  const result: Record<string, { configured: boolean; masked?: string }> = {};
  for (const key of envKeys) {
    const value = settings[key] || process.env[key] || "";
    result[key] = {
      configured: !!value,
      masked: value ? value.slice(0, 4) + "..." + value.slice(-4) : undefined,
    };
  }
  return result;
}
