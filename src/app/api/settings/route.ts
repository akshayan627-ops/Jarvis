import { NextRequest, NextResponse } from "next/server";
import { readSettings, writeSettings, updateEnvFromSettings, getSettingStatus } from "@/lib/server/settings";

export async function GET() {
  const settings = readSettings();
  const status = getSettingStatus();
  return NextResponse.json({ settings, status });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const allowedKeys = [
      "groqApiKey", "GROQ_API_KEY",
      "geminiApiKey", "GEMINI_API_KEY",
      "tavilyApiKey", "TAVILY_API_KEY",
      "databaseUrl", "DATABASE_URL",
      "googleSheetsWebhookUrl", "GOOGLE_SHEETS_WEBHOOK_URL",
      "ollamaUrl", "OLLAMA_URL", "ollamaModel", "OLLAMA_MODEL",
      "piperExe", "PIPER_EXE", "piperModel", "PIPER_MODEL",
      "browserbaseApiKey", "BROWSERBASE_API_KEY",
      "pexelsApiKey", "PEXELS_API_KEY",
      "callpilotDashboardUrl", "CALLPILOT_DASHBOARD_URL",
      "meetingLinkTemplate", "MEETING_LINK_TEMPLATE",
      "aiVideoToolUrl", "AI_VIDEO_TOOL_URL",
      "defaultLeadCountry", "DEFAULT_LEAD_COUNTRY",
      "defaultLeadRegion", "DEFAULT_LEAD_REGION",
      "googleClientId", "GOOGLE_CLIENT_ID",
      "googleClientSecret", "GOOGLE_CLIENT_SECRET",
      "googleConnected",
    ];

    const filtered: Record<string, string> = {};
    for (const key of Object.keys(body)) {
      if (allowedKeys.includes(key)) {
        filtered[key] = String(body[key]);
      }
    }

    writeSettings(filtered);
    updateEnvFromSettings(filtered);

    return NextResponse.json({ success: true, keys: Object.keys(filtered), status: getSettingStatus() });
  } catch (err) {
    console.error("Settings POST error:", err);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
