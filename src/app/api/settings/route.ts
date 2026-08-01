import { NextRequest, NextResponse } from "next/server";
import { readSettings, writeSettings, updateEnvFromSettings, getSettingStatus } from "@/lib/server/settings";

export async function GET() {
  const settings = readSettings();
  const status = getSettingStatus();
  return NextResponse.json({ settings, status });
}

export async function POST(req: NextRequest) {
  const body = await req.json();

  // Validate keys
  const allowedKeys = [
    "groqApiKey", "geminiApiKey", "tavilyApiKey", "databaseUrl",
    "googleSheetsWebhookUrl", "ollamaUrl", "ollamaModel",
    "piperExe", "piperModel", "browserbaseApiKey",
    "defaultLeadCountry", "defaultLeadRegion",
    "googleClientId", "googleClientSecret",
  ];

  const filtered: Record<string, string> = {};
  for (const key of allowedKeys) {
    if (body[key] !== undefined) {
      filtered[key] = String(body[key]);
    }
  }

  // Save to settings
  const current = readSettings();
  const updated = { ...current, ...filtered };
  writeSettings(updated);

  // Update env vars at runtime and .env.local
  updateEnvFromSettings(filtered);

  return NextResponse.json({ success: true, keys: Object.keys(filtered) });
}
