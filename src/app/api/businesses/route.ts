import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { businesses } from "@/db/schema";
import { readLocalJson, writeLocalJson } from "@/lib/local-store";
import { eq, desc } from "drizzle-orm";

interface LocalBusiness {
  id: string;
  name: string;
  niche: string;
  website: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  region: string;
  country: string;
  notes: string;
  tags: string;
  createdAt: string;
  updatedAt: string;
}

export async function GET() {
  const db = getDb();
  if (db) {
    try {
      const result = await db.select().from(businesses).orderBy(desc(businesses.createdAt));
      return NextResponse.json({ businesses: result });
    } catch (error) {
      console.error("DB businesses error:", error);
    }
  }

  const localBusinesses = readLocalJson<LocalBusiness>("local-crm.json");
  return NextResponse.json({ businesses: localBusinesses });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const db = getDb();

  if (db) {
    try {
      const result = await db.insert(businesses).values({
        name: body.name,
        niche: body.niche,
        website: body.website,
        phone: body.phone,
        email: body.email,
        address: body.address,
        city: body.city,
        region: body.region,
        country: body.country,
        notes: body.notes,
        tags: body.tags,
      }).returning();
      return NextResponse.json({ business: result[0] });
    } catch (error) {
      console.error("DB business insert error:", error);
    }
  }

  const localBusinesses = readLocalJson<LocalBusiness>("local-crm.json");
  const newBusiness: LocalBusiness = {
    id: crypto.randomUUID(),
    name: body.name || "",
    niche: body.niche || "",
    website: body.website || "",
    phone: body.phone || "",
    email: body.email || "",
    address: body.address || "",
    city: body.city || "",
    region: body.region || "",
    country: body.country || "",
    notes: body.notes || "",
    tags: body.tags || "",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  localBusinesses.push(newBusiness);
  writeLocalJson("local-crm.json", localBusinesses);
  return NextResponse.json({ business: newBusiness });
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

  const db = getDb();
  if (db) {
    try {
      await db.delete(businesses).where(eq(businesses.id, id as any));
      return NextResponse.json({ success: true });
    } catch (error) {
      console.error("DB business delete error:", error);
    }
  }

  const localBusinesses = readLocalJson<LocalBusiness>("local-crm.json");
  const filtered = localBusinesses.filter((b) => b.id !== id);
  writeLocalJson("local-crm.json", filtered);
  return NextResponse.json({ success: true });
}
