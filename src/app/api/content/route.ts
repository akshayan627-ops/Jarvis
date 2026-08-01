import { NextRequest, NextResponse } from "next/server";
import { createContentProject, getContentProjects, getPublishingInstructions } from "@/lib/agents/content";

export async function GET() {
  const projects = getContentProjects();
  return NextResponse.json({ projects });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const project = await createContentProject({
    topic: body.topic || "",
    platform: body.platform || "youtube",
    type: body.type || "video",
  });
  const instructions = getPublishingInstructions(project);
  return NextResponse.json({ project, instructions });
}
