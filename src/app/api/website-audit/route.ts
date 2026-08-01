import { NextRequest, NextResponse } from "next/server";
import { auditWebsite } from "@/lib/agents/websiteAuditor";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const url = body.url;

  if (!url) {
    return NextResponse.json({ error: "URL is required" }, { status: 400 });
  }

  const result = await auditWebsite(url);
  return NextResponse.json(result);
}
