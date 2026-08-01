import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "jarvisos",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
    providers: {
      groq: !!process.env.GROQ_API_KEY,
      gemini: !!process.env.GEMINI_API_KEY,
      tavily: !!process.env.TAVILY_API_KEY,
      database: !!process.env.DATABASE_URL,
      ollama: !!(process.env.OLLAMA_URL || process.env.OLLAMA_BASE_URL),
    },
  });
}
