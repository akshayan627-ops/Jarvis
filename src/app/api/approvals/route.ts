import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { approvals } from "@/db/schema";
import { readLocalJson, writeLocalJson } from "@/lib/local-store";
import { eq, desc } from "drizzle-orm";

interface LocalApproval {
  id: string;
  actionType: string;
  description: string;
  status: string;
  payload: Record<string, unknown>;
  result: Record<string, unknown>;
  createdAt: string;
  resolvedAt?: string;
}

export async function GET(req: NextRequest) {
  const status = req.nextUrl.searchParams.get("status");
  const db = getDb();

  if (db) {
    try {
      const result = status
        ? await db.select().from(approvals).where(eq(approvals.status, status)).orderBy(desc(approvals.createdAt))
        : await db.select().from(approvals).orderBy(desc(approvals.createdAt));
      return NextResponse.json({ approvals: result });
    } catch (error) {
      console.error("DB approvals error:", error);
    }
  }

  const localApprovals = readLocalJson<LocalApproval>("approvals.json");
  const filtered = status ? localApprovals.filter((a) => a.status === status) : localApprovals;
  return NextResponse.json({ approvals: filtered });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const db = getDb();

  if (db) {
    try {
      const result = await db.insert(approvals).values({
        actionType: body.actionType,
        description: body.description,
        status: body.status || "pending",
        payload: body.payload || null,
        result: body.result || null,
      }).returning();
      return NextResponse.json({ approval: result[0] });
    } catch (error) {
      console.error("DB approval insert error:", error);
    }
  }

  const localApprovals = readLocalJson<LocalApproval>("approvals.json");
  const newApproval: LocalApproval = {
    id: crypto.randomUUID(),
    actionType: body.actionType || "",
    description: body.description || "",
    status: body.status || "pending",
    payload: body.payload || {},
    result: body.result || {},
    createdAt: new Date().toISOString(),
  };

  localApprovals.push(newApproval);
  writeLocalJson("approvals.json", localApprovals);
  return NextResponse.json({ approval: newApproval });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const { id, status } = body;
  if (!id || !status) return NextResponse.json({ error: "ID and status required" }, { status: 400 });

  const db = getDb();
  if (db) {
    try {
      const result = await db.update(approvals)
        .set({ status, resolvedAt: new Date() })
        .where(eq(approvals.id, id as any))
        .returning();
      return NextResponse.json({ approval: result[0] });
    } catch (error) {
      console.error("DB approval update error:", error);
    }
  }

  const localApprovals = readLocalJson<LocalApproval>("approvals.json");
  const idx = localApprovals.findIndex((a) => a.id === id);
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });

  localApprovals[idx].status = status;
  localApprovals[idx].resolvedAt = new Date().toISOString();
  writeLocalJson("approvals.json", localApprovals);
  return NextResponse.json({ approval: localApprovals[idx] });
}
