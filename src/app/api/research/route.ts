import { NextRequest, NextResponse } from "next/server";
import { tavilyResearch } from "@/lib/agents/research";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const query = body.query;

  if (!query) {
    return NextResponse.json({ error: "Query is required" }, { status: 400 });
  }

  const result = await tavilyResearch(query);
  return NextResponse.json(result);
}
