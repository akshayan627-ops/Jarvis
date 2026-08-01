import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: { root: process.cwd() },
  headers: async () => [{
    source: "/(.*)",
    headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      // Camera permission is now allowed - user can toggle on/off
      { key: "Permissions-Policy", value: "camera=(self), geolocation=(), payment=()" },
    ],
  }],
};

export default nextConfig;
