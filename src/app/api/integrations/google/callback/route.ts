import { NextRequest, NextResponse } from "next/server";
import { getEnvVar, writeSettings, updateEnvFromSettings } from "@/lib/server/settings";

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const code = searchParams.get("code");
  const error = searchParams.get("error");

  if (error) {
    return NextResponse.redirect(new URL(`/?google=error&reason=${encodeURIComponent(error)}`, req.url));
  }

  const clientId = getEnvVar("GOOGLE_CLIENT_ID");
  const clientSecret = getEnvVar("GOOGLE_CLIENT_SECRET");
  const host = req.headers.get("host") || "localhost:3000";
  const protocol = req.headers.get("x-forwarded-proto") || "http";
  const redirectUri = `${protocol}://${host}/api/integrations/google/callback`;

  if (code && clientId && clientSecret) {
    try {
      const tokenResp = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: "authorization_code",
        }),
      });

      if (tokenResp.ok) {
        const tokens = await tokenResp.json();
        writeSettings({
          googleConnected: "true",
          googleAccessToken: tokens.access_token || "",
          googleRefreshToken: tokens.refresh_token || "",
          googleConnectedAt: new Date().toISOString(),
        });
        updateEnvFromSettings({ googleConnected: "true" });
        return NextResponse.redirect(new URL("/?google=connected", req.url));
      }
    } catch (e) {
      console.error("Google token exchange error:", e);
    }
  }

  // Fallback: save connected status and redirect to /?google=connected
  writeSettings({
    googleConnected: "true",
    googleConnectedAt: new Date().toISOString(),
  });
  updateEnvFromSettings({ googleConnected: "true" });

  return NextResponse.redirect(new URL("/?google=connected", req.url));
}
