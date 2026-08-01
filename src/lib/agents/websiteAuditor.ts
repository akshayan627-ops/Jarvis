export interface AuditResult {
  url: string;
  score: number;
  findings: {
    category: string;
    status: "good" | "warning" | "missing";
    detail: string;
  }[];
  opportunity: string;
}

export async function auditWebsite(url: string): Promise<AuditResult> {
  // Normalize URL
  let normalizedUrl = url;
  if (!normalizedUrl.startsWith("http")) normalizedUrl = "https://" + normalizedUrl;

  // SSRF protection: block private IPs
  try {
    const parsed = new URL(normalizedUrl);
    const hostname = parsed.hostname;
    if (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname.startsWith("192.168.") ||
      hostname.startsWith("10.") ||
      hostname.startsWith("172.") ||
      hostname.endsWith(".local") ||
      hostname.endsWith(".internal")
    ) {
      return { url: normalizedUrl, score: 0, findings: [{ category: "security", status: "warning", detail: "Private/internal URLs are not audited." }], opportunity: "N/A" };
    }
  } catch {
    return { url: normalizedUrl, score: 0, findings: [{ category: "url", status: "warning", detail: "Invalid URL format." }], opportunity: "N/A" };
  }

  const findings: AuditResult["findings"] = [];
  let html = "";

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    const resp = await fetch(normalizedUrl, {
      signal: controller.signal,
      headers: { "User-Agent": "JarvisOS-Auditor/1.0" },
    });
    clearTimeout(timeout);

    if (!resp.ok) {
      return { url: normalizedUrl, score: 0, findings: [{ category: "access", status: "warning", detail: `Site returned ${resp.status}` }], opportunity: "N/A" };
    }

    html = await resp.text();
  } catch (err) {
    return { url: normalizedUrl, score: 0, findings: [{ category: "access", status: "warning", detail: `Could not fetch: ${err instanceof Error ? err.message : "Unknown error"}` }], opportunity: "N/A" };
  }

  // Check for contact info
  const hasEmail = /[\w.-]+@[\w.-]+\.\w+/.test(html);
  const hasPhone = /[\+]?[\d\s\-\(\)]{10,}/.test(html);
  const hasContactPage = /contact/i.test(html);
  findings.push({
    category: "Contact Information",
    status: (hasEmail && hasPhone) || (hasContactPage && (hasEmail || hasPhone)) ? "good" : hasEmail || hasPhone || hasContactPage ? "warning" : "missing",
    detail: hasEmail && hasPhone ? "Email and phone found" : hasContactPage ? "Contact page detected" : hasEmail ? "Email found, no phone" : hasPhone ? "Phone found, no email" : "No contact info found",
  });

  // Check for booking/appointment
  const hasBooking = /book|appointment|schedule|calendar|reserv/i.test(html);
  findings.push({
    category: "Online Booking",
    status: hasBooking ? "good" : "missing",
    detail: hasBooking ? "Booking/appointment system detected" : "No booking system found — big opportunity for AI receptionist",
  });

  // Check for after-hours
  const hasHours = /hours|open|closed|monday|tuesday|wednesday/i.test(html);
  const hasAfterHours = /after.?hours|24.?7|emergency|voicemail/i.test(html);
  findings.push({
    category: "After-Hours Support",
    status: hasAfterHours ? "good" : hasHours ? "warning" : "missing",
    detail: hasAfterHours ? "After-hours support detected" : hasHours ? "Business hours listed but no after-hours support" : "No hours or after-hours support found",
  });

  // Check for chat widget
  const hasChat = /chat|live.?chat|intercom|zendesk|crisp|tawk/i.test(html);
  findings.push({
    category: "Live Chat",
    status: hasChat ? "good" : "missing",
    detail: hasChat ? "Chat widget detected" : "No chat widget — AI receptionist could fill this gap",
  });

  // Check for structured data
  const hasStructured = /application\/ld\+json|schema\.org|structured-data/i.test(html);
  findings.push({
    category: "SEO / Structured Data",
    status: hasStructured ? "good" : "warning",
    detail: hasStructured ? "Structured data found" : "No structured data — could improve local SEO",
  });

  // Calculate score
  const good = findings.filter((f) => f.status === "good").length;
  const score = Math.round((good / findings.length) * 100);

  // Determine CallPilotAI opportunity
  let opportunity = "Low";
  if (!hasBooking && !hasAfterHours && !hasChat) opportunity = "High";
  else if (!hasBooking || !hasAfterHours) opportunity = "Medium";

  return { url: normalizedUrl, score, findings, opportunity };
}
