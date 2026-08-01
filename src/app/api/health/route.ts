import { NextResponse } from "next/server";
import { getEnvVar } from "@/lib/server/settings";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "jarvisos",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
    providers: {
      groq: !!getEnvVar("GROQ_API_KEY"),
      gemini: !!getEnvVar("GEMINI_API_KEY"),
      tavily: !!getEnvVar("TAVILY_API_KEY"),
      database: !!getEnvVar("DATABASE_URL"),
      ollama: !!(getEnvVar("OLLAMA_URL") || getEnvVar("OLLAMA_BASE_URL")),
      google: !!getEnvVar("GOOGLE_CLIENT_ID"),
      pexels: !!getEnvVar("PEXELS_API_KEY"),
    },
  });
}
