import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { tasks } from "@/db/schema";
import { readLocalJson, writeLocalJson } from "@/lib/local-store";
import { eq, desc } from "drizzle-orm";

interface LocalTask {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  agentType: string;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export async function GET(req: NextRequest) {
  const status = req.nextUrl.searchParams.get("status");
  const db = getDb();

  if (db) {
    try {
      const result = status
        ? await db.select().from(tasks).where(eq(tasks.status, status)).orderBy(desc(tasks.createdAt))
        : await db.select().from(tasks).orderBy(desc(tasks.createdAt));
      return NextResponse.json({ tasks: result });
    } catch (error) {
      console.error("DB tasks error:", error);
    }
  }

  const localTasks = readLocalJson<LocalTask>("tasks.json");
  const filtered = status ? localTasks.filter((t) => t.status === status) : localTasks;
  return NextResponse.json({ tasks: filtered });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const db = getDb();

  if (db) {
    try {
      const result = await db.insert(tasks).values({
        title: body.title,
        description: body.description,
        status: body.status || "pending",
        priority: body.priority || "medium",
        agentType: body.agentType,
        metadata: body.metadata || null,
      }).returning();
      return NextResponse.json({ task: result[0] });
    } catch (error) {
      console.error("DB task insert error:", error);
    }
  }

  const localTasks = readLocalJson<LocalTask>("tasks.json");
  const newTask: LocalTask = {
    id: crypto.randomUUID(),
    title: body.title || "",
    description: body.description || "",
    status: body.status || "pending",
    priority: body.priority || "medium",
    agentType: body.agentType || "",
    metadata: body.metadata || {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  localTasks.push(newTask);
  writeLocalJson("tasks.json", localTasks);
  return NextResponse.json({ task: newTask });
}
