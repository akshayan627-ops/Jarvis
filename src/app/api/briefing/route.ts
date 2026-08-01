import { NextResponse } from "next/server";
import { generateBriefing, getBriefingData } from "@/lib/agents/briefing";

export async function GET() {
  try {
    const briefing = await generateBriefing();
    return NextResponse.json({ briefing });
  } catch (err) {
    console.error("Briefing API error:", err);
    const data = getBriefingData();
    return NextResponse.json({ briefing: data, error: "AI briefing generation failed, raw data returned" });
  }
}
