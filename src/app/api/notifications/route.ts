import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { notifications } from "@/db/schema";
import { readLocalJson, writeLocalJson } from "@/lib/local-store";
import { desc } from "drizzle-orm";

interface LocalNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export async function GET() {
  const db = getDb();

  if (db) {
    try {
      const result = await db.select().from(notifications).orderBy(desc(notifications.createdAt)).limit(50);
      return NextResponse.json({ notifications: result });
    } catch (error) {
      console.error("DB notifications error:", error);
    }
  }

  const localNotifications = readLocalJson<LocalNotification>("notifications.json");
  return NextResponse.json({ notifications: localNotifications });
}
