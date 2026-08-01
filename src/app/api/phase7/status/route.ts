import { NextResponse } from "next/server";
import { getLlmStatus } from "@/lib/llm/router";
import { getEnvVar } from "@/lib/server/settings";

export async function GET() {
  const providers = await getLlmStatus();

  const capabilities = {
    leadGeneration: {
      status: !!getEnvVar("TAVILY_API_KEY") ? "live" : "needs_key",
      description: "Find leads by niche and location, score them, draft outreach, track interest",
      keyRequired: "TAVILY_API_KEY",
    },
    crm: {
      status: "live",
      description: "Local CRM with deduplication, outreach tracking, and Google Sheets sync",
    },
    contentCreation: {
      status: "live",
      description: "Generate video scripts, create content projects, get publishing instructions",
    },
    research: {
      status: !!getEnvVar("TAVILY_API_KEY") ? "live" : "needs_key",
      description: "Live web research using Tavily",
      keyRequired: "TAVILY_API_KEY",
    },
    websiteAudit: {
      status: "live",
      description: "Audit websites for contact info, booking, and AI receptionist opportunity",
    },
    dailyBriefing: {
      status: "live",
      description: "Morning/evening debrief on business status",
    },
    webcam: {
      status: "live",
      description: "Camera feed on/off via voice command",
    },
    memory: {
      status: "live",
      description: "Keyword-searchable memory storage",
    },
    googleSheets: {
      status: !!getEnvVar("GOOGLE_SHEETS_WEBHOOK_URL") ? "live" : "needs_key",
      description: "Auto-sync leads to Google Sheets",
      keyRequired: "GOOGLE_SHEETS_WEBHOOK_URL",
    },
    browserAutomation: {
      status: !!getEnvVar("BROWSERBASE_API_KEY") ? "configured" : "needs_key",
      description: "Browser automation for posting content",
      keyRequired: "BROWSERBASE_API_KEY",
    },
    googleOAuth: {
      status: !!getEnvVar("GOOGLE_CLIENT_ID") ? "configured" : "needs_key",
      description: "Google OAuth integration",
      keyRequired: "GOOGLE_CLIENT_ID",
    },
    pexels: {
      status: !!getEnvVar("PEXELS_API_KEY") ? "configured" : "needs_key",
      description: "Pexels stock video search",
      keyRequired: "PEXELS_API_KEY",
    },
    providers,
  };

  return NextResponse.json(capabilities);
}
