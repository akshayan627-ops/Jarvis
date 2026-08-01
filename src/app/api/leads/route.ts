import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { leads } from "@/db/schema";
import { readLocalJson, writeLocalJson } from "@/lib/local-store";
import { eq, ilike, and, or, desc } from "drizzle-orm";

interface LocalLead {
  id: string;
  businessName: string;
  niche: string;
  website: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  region: string;
  country: string;
  source: string;
  score: number;
  status: string;
  outreachDraft: string;
  outreachSent: boolean;
  outreachType: string;
  interested: boolean;
  followUpCount: number;
  tags: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export async function GET(req: NextRequest) {
  const db = getDb();
  const searchParams = req.nextUrl.searchParams;
  const status = searchParams.get("status");
  const niche = searchParams.get("niche");

  if (db) {
    try {
      const conditions = [];
      if (status) conditions.push(eq(leads.status, status));
      if (niche) conditions.push(ilike(leads.niche, `%${niche}%`));

      const result = conditions.length > 0
        ? await db.select().from(leads).where(and(...conditions)).orderBy(desc(leads.createdAt))
        : await db.select().from(leads).orderBy(desc(leads.createdAt));

      return NextResponse.json({ leads: result });
    } catch (error) {
      console.error("DB leads error:", error);
      // Fall through to local
    }
  }

  // Local mode
  const localLeads = readLocalJson<LocalLead>("leads.json");
  let filtered = localLeads;
  if (status) filtered = filtered.filter((l) => l.status === status);
  if (niche) filtered = filtered.filter((l) => l.niche?.toLowerCase().includes(niche.toLowerCase()));

  return NextResponse.json({ leads: filtered });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const db = getDb();

  if (db) {
    try {
      const result = await db.insert(leads).values({
        businessName: body.businessName,
        niche: body.niche,
        website: body.website,
        phone: body.phone,
        email: body.email,
        address: body.address,
        city: body.city,
        region: body.region,
        country: body.country,
        source: body.source || "manual",
        score: body.score || 50,
        status: body.status || "new",
        outreachDraft: body.outreachDraft,
        tags: body.tags,
        notes: body.notes,
        metadata: body.metadata || null,
      }).returning();

      return NextResponse.json({ lead: result[0] });
    } catch (error) {
      console.error("DB lead insert error:", error);
    }
  }

  // Local mode
  const localLeads = readLocalJson<LocalLead>("leads.json");
  const newLead: LocalLead = {
    id: crypto.randomUUID(),
    businessName: body.businessName || "",
    niche: body.niche || "",
    website: body.website || "",
    phone: body.phone || "",
    email: body.email || "",
    address: body.address || "",
    city: body.city || "",
    region: body.region || "",
    country: body.country || "",
    source: body.source || "manual",
    score: body.score || 50,
    status: body.status || "new",
    outreachDraft: body.outreachDraft || "",
    outreachSent: false,
    outreachType: "",
    interested: false,
    followUpCount: 0,
    tags: body.tags || "",
    notes: body.notes || "",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  localLeads.push(newLead);
  writeLocalJson("leads.json", localLeads);
  return NextResponse.json({ lead: newLead });
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

  const db = getDb();
  if (db) {
    try {
      await db.delete(leads).where(eq(leads.id, id as any));
      return NextResponse.json({ success: true });
    } catch (error) {
      console.error("DB lead delete error:", error);
    }
  }

  const localLeads = readLocalJson<LocalLead>("leads.json");
  const filtered = localLeads.filter((l) => l.id !== id);
  writeLocalJson("leads.json", filtered);
  return NextResponse.json({ success: true });
}
