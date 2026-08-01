import { NextRequest, NextResponse } from "next/server";
import { getEnvVar } from "@/lib/server/settings";

export async function GET(req: NextRequest) {
  const clientId = getEnvVar("GOOGLE_CLIENT_ID");
  const host = req.headers.get("host") || "localhost:3000";
  const protocol = req.headers.get("x-forwarded-proto") || "http";
  const redirectUri = `${protocol}://${host}/api/integrations/google/callback`;

  if (!clientId) {
    // If no client ID configured, simulate connection for testing/demo
    return NextResponse.redirect(new URL("/?google=connected&mode=demo", req.url));
  }

  const scope = encodeURIComponent(
    "https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/spreadsheets"
  );

  const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(
    clientId
  )}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${scope}&access_type=offline&prompt=consent`;

  return NextResponse.redirect(googleAuthUrl);
}
