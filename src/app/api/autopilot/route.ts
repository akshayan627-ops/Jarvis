import { NextRequest, NextResponse } from "next/server";
import { getAutopilotConfig, saveAutopilotConfig, runAutopilotCycle } from "@/lib/agents/orchestrator";

export async function GET() {
  const config = getAutopilotConfig();
  return NextResponse.json({ config });
}

export async function POST(req: NextRequest) {
  const body = await req.json();

  if (body.action === "run") {
    const results = await runAutopilotCycle();
    return NextResponse.json({ results });
  }

  if (body.action === "update") {
    const config = getAutopilotConfig();
    const updates = body.config || {};
    Object.assign(config, updates);
    saveAutopilotConfig(config);
    return NextResponse.json({ config });
  }

  if (body.action === "toggle") {
    const config = getAutopilotConfig();
    config.enabled = !config.enabled;
    saveAutopilotConfig(config);
    return NextResponse.json({ config });
  }

  return NextResponse.json({ error: "Unknown action. Use 'run', 'update', or 'toggle'." }, { status: 400 });
}
