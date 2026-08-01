import { NextResponse } from "next/server";
import { getMeetings } from "@/lib/agents/dealPipeline";

export async function GET() {
  const meetings = getMeetings();
  return NextResponse.json({ meetings });
}
