import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { memories } from "@/db/schema";
import { readLocalJson, writeLocalJson } from "@/lib/local-store";
import { eq, desc, ilike } from "drizzle-orm";

interface LocalMemory {
  id: string;
  content: string;
  category: string;
  source: string;
  pinned: boolean;
  tags: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get("q");
  const db = getDb();

  if (db) {
    try {
      const result = query
        ? await db.select().from(memories).where(ilike(memories.content, `%${query}%`)).orderBy(desc(memories.createdAt))
        : await db.select().from(memories).orderBy(desc(memories.createdAt));
      return NextResponse.json({ memories: result });
    } catch (error) {
      console.error("DB memory error:", error);
    }
  }

  const localMemories = readLocalJson<LocalMemory>("memories.json");
  const filtered = query ? localMemories.filter((m) => m.content.toLowerCase().includes(query!.toLowerCase())) : localMemories;
  return NextResponse.json({ memories: filtered });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const db = getDb();

  if (db) {
    try {
      const result = await db.insert(memories).values({
        content: body.content,
        category: body.category || "general",
        source: body.source || "user",
        pinned: body.pinned || false,
        tags: body.tags,
        metadata: body.metadata || null,
      }).returning();
      return NextResponse.json({ memory: result[0] });
    } catch (error) {
      console.error("DB memory insert error:", error);
    }
  }

  const localMemories = readLocalJson<LocalMemory>("memories.json");
  const newMemory: LocalMemory = {
    id: crypto.randomUUID(),
    content: body.content || "",
    category: body.category || "general",
    source: body.source || "user",
    pinned: body.pinned || false,
    tags: body.tags || "",
    metadata: body.metadata || {},
    createdAt: new Date().toISOString(),
  };

  localMemories.push(newMemory);
  writeLocalJson("memories.json", localMemories);
  return NextResponse.json({ memory: newMemory });
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

  const db = getDb();
  if (db) {
    try {
      await db.delete(memories).where(eq(memories.id, id as any));
      return NextResponse.json({ success: true });
    } catch (error) {
      console.error("DB memory delete error:", error);
    }
  }

  const localMemories = readLocalJson<LocalMemory>("memories.json");
  writeLocalJson("memories.json", localMemories.filter((m) => m.id !== id));
  return NextResponse.json({ success: true });
}
