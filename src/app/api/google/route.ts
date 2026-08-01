import { NextResponse } from "next/server";
import { getEnvVar, readSettings } from "@/lib/server/settings";

export async function GET() {
  const settings = readSettings();
  const connected = settings.googleConnected === "true" || !!getEnvVar("GOOGLE_CLIENT_ID");

  return NextResponse.json({
    connected,
    clientIdConfigured: !!getEnvVar("GOOGLE_CLIENT_ID"),
    clientSecretConfigured: !!getEnvVar("GOOGLE_CLIENT_SECRET"),
    webhookConfigured: !!getEnvVar("GOOGLE_SHEETS_WEBHOOK_URL"),
  });
}
