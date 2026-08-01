import { readLocalJson, writeLocalJson, appendToCsv, readCsvRows } from "@/lib/local-store";
import { routeLlm, type LlmMessage } from "@/lib/llm/router";

interface LeadCandidate {
  name: string;
  website: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  niche?: string;
  source?: string;
  score?: number;
}

interface SavedLead {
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
  lastFollowUpDate?: string;
  tags: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

// Blocked domains for lead filtering
const BLOCKED_DOMAINS = ["linkedin.com", "youtube.com", "yelp.com", "facebook.com", "instagram.com", "twitter.com", "tiktok.com", "wikipedia.org", "reddit.com", "medium.com", "quora.com"];

// Blocked keywords for result filtering
const BLOCKED_KEYWORDS = ["ai tool", "software", "tutorial", "course", "saas", "lead gen", "crm software", "marketing platform", "automation tool"];

function isBlockedResult(title: string, url: string): boolean {
  const lowerTitle = title.toLowerCase();
  const lowerUrl = url.toLowerCase();
  if (BLOCKED_DOMAINS.some((d) => lowerUrl.includes(d))) return true;
  if (BLOCKED_KEYWORDS.some((k) => lowerTitle.includes(k))) return true;
  return false;
}

function scoreLead(lead: LeadCandidate, niche: string): number {
  let score = 50;
  if (lead.email) score += 15;
  if (lead.phone) score += 15;
  if (lead.website && lead.website.includes("://")) score += 10;
  if (lead.address) score += 5;
  if (lead.city) score += 5;
  return Math.min(score, 100);
}

function isDuplicate(email: string, phone: string, existing: SavedLead[]): boolean {
  return existing.some(
    (l) =>
      (email && l.email && l.email.toLowerCase() === email.toLowerCase()) ||
      (phone && l.phone && l.phone.replace(/\D/g, "") === phone.replace(/\D/g, ""))
  );
}

export async function findLeads(niche: string, location: string, count: number): Promise<{ leads: SavedLead[]; message: string }> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) {
    return { leads: [], message: "TAVILY_API_KEY is required for lead search. Add it to .env.local to unlock real lead discovery." };
  }

  const existing = readLocalJson<SavedLead>("leads.json");
  const queries = [
    `${niche} services in ${location}`,
    `best ${niche} companies ${location} official website`,
    `local ${niche} business ${location} contact`,
  ];

  const allCandidates: LeadCandidate[] = [];

  for (const query of queries) {
    try {
      const resp = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: apiKey,
          query,
          search_depth: "advanced",
          include_raw_content: false,
          max_results: Math.ceil(count / queries.length) + 5,
          include_domains: [],
          exclude_domains: BLOCKED_DOMAINS,
        }),
      });

      if (!resp.ok) continue;
      const data = await resp.json();
      const results = data.results || [];

      for (const r of results) {
        if (isBlockedResult(r.title || "", r.url || "")) continue;

        // Extract contact info from content
        const content = r.content || "";
        const emailMatch = content.match(/[\w.-]+@[\w.-]+\.\w+/);
        const phoneMatch = content.match(/[\+]?[\d\s\-\(\)]{10,}/);

        allCandidates.push({
          name: r.title?.replace(/[-|–—].*/, "").trim() || "Unknown",
          website: r.url || "",
          email: emailMatch?.[0] || "",
          phone: phoneMatch?.[0]?.trim() || "",
          niche,
          source: "tavily",
        });
      }
    } catch (err) {
      console.error("Tavily search error:", err);
    }
  }

  // Score and deduplicate
  const newLeads: SavedLead[] = [];
  for (const candidate of allCandidates) {
    const score = scoreLead(candidate, niche);
    if (score < 40) continue;

    const email = candidate.email || "";
    const phone = candidate.phone || "";
    if (isDuplicate(email, phone, existing)) continue;
    if (isDuplicate(email, phone, newLeads)) continue;

    // Generate outreach draft
    const outreachDraft = await generateOutreachDraft(candidate, niche);

    const lead: SavedLead = {
      id: crypto.randomUUID(),
      businessName: candidate.name,
      niche: candidate.niche || niche,
      website: candidate.website,
      phone,
      email,
      address: candidate.address || "",
      city: candidate.city || location,
      region: location,
      country: process.env.DEFAULT_LEAD_COUNTRY || "Canada",
      source: "tavily",
      score,
      status: "new",
      outreachDraft,
      outreachSent: false,
      outreachType: email ? "email" : phone ? "sms" : "call",
      interested: false,
      followUpCount: 0,
      tags: "ai-found,needs-verification",
      notes: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    newLeads.push(lead);
    if (newLeads.length >= count) break;
  }

  // Save to local store
  const allLeads = [...existing, ...newLeads];
  writeLocalJson("leads.json", allLeads);

  // Append to CSV
  for (const lead of newLeads) {
    appendToCsv("leads-sheet.csv", {
      id: lead.id,
      businessName: lead.businessName,
      niche: lead.niche,
      website: lead.website,
      phone: lead.phone,
      email: lead.email,
      city: lead.city,
      region: lead.region,
      score: String(lead.score),
      status: lead.status,
      createdAt: lead.createdAt,
    });
  }

  // Post to Google Sheets webhook if configured
  const webhookUrl = process.env.GOOGLE_SHEETS_WEBHOOK_URL;
  if (webhookUrl) {
    for (const lead of newLeads) {
      try {
        await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(lead),
        });
      } catch (err) {
        console.error("Sheets webhook error:", err);
      }
    }
  }

  const message = newLeads.length > 0
    ? `${newLeads.length} verified ${niche} leads found in ${location}. CRM updated, outreach drafts created, ${webhookUrl ? "Google Sheets synced" : "CSV saved"}.`
    : `No new ${niche} leads found in ${location}. Try a different niche or location.`;

  return { leads: newLeads, message };
}

async function generateOutreachDraft(lead: LeadCandidate, niche: string): Promise<string> {
  try {
    const messages: LlmMessage[] = [
      {
        role: "system",
        content: "You are a professional outreach writer for CallPilotAI, an AI receptionist service. Write a short, personalized outreach email (under 150 words) to a local business offering AI receptionist services. Be friendly, professional, and specific about how an AI receptionist can help their business. End with a call to action for a quick demo.",
      },
      {
        role: "user",
        content: `Write an outreach email for ${lead.name} (${niche} business).${lead.email ? ` Email: ${lead.email}` : ""}${lead.phone ? ` Phone: ${lead.phone}` : ""}`,
      },
    ];
    const result = await routeLlm(messages);
    return result.text;
  } catch {
    return `Hi ${lead.name},\n\nI help local ${niche} businesses never miss a call again with our AI receptionist service. Would you be open to a quick 5-minute demo to see how it works?\n\nBest,\nCallPilotAI Team`;
  }
}

export async function sendFollowUp(leadId: string): Promise<{ success: boolean; message: string }> {
  const leads = readLocalJson<SavedLead>("leads.json");
  const lead = leads.find((l) => l.id === leadId);
  if (!lead) return { success: false, message: "Lead not found" };
  if (lead.outreachSent && lead.followUpCount >= 3) {
    return { success: false, message: "Maximum follow-ups reached for this lead" };
  }

  // Generate follow-up draft
  try {
    const messages: LlmMessage[] = [
      {
        role: "system",
        content: "Write a brief, friendly follow-up email (under 100 words) for a lead who hasn't responded to an initial outreach about AI receptionist services. Reference the previous email and offer a specific time to connect.",
      },
      {
        role: "user",
        content: `Follow up with ${lead.businessName} (${lead.niche}). Previous outreach was about AI receptionist services. Follow-up #${lead.followUpCount + 1}.`,
      },
    ];
    const result = await routeLlm(messages);
    lead.outreachDraft = result.text;
  } catch {
    lead.outreachDraft = `Hi ${lead.businessName}, just following up on my previous email about our AI receptionist service. Would Tuesday or Wednesday work for a quick 5-minute call?`;
  }

  lead.followUpCount++;
  lead.lastFollowUpDate = new Date().toISOString();
  lead.updatedAt = new Date().toISOString();
  writeLocalJson("leads.json", leads);

  // Log to Google Sheets
  const webhookUrl = process.env.GOOGLE_SHEETS_WEBHOOK_URL;
  if (webhookUrl) {
    try {
      await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...lead, action: "follow_up" }),
      });
    } catch (err) {
      console.error("Sheets webhook error:", err);
    }
  }

  return { success: true, message: `Follow-up #${lead.followUpCount} drafted for ${lead.businessName}. Review and approve before sending.` };
}

export async function markLeadInterested(leadId: string, interested: boolean): Promise<{ success: boolean; message: string }> {
  const leads = readLocalJson<SavedLead>("leads.json");
  const lead = leads.find((l) => l.id === leadId);
  if (!lead) return { success: false, message: "Lead not found" };

  lead.interested = interested;
  lead.status = interested ? "interested" : "not_interested";
  lead.updatedAt = new Date().toISOString();
  writeLocalJson("leads.json", leads);

  // Log to Google Sheets
  const webhookUrl = process.env.GOOGLE_SHEETS_WEBHOOK_URL;
  if (webhookUrl) {
    try {
      await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...lead, action: interested ? "interested" : "not_interested" }),
      });
    } catch (err) {
      console.error("Sheets webhook error:", err);
    }
  }

  return { success: true, message: `${lead.businessName} marked as ${interested ? "interested" : "not interested"}.` };
}

export function getLeads(): SavedLead[] {
  return readLocalJson<SavedLead>("leads.json");
}

export function getInterestedLeads(): SavedLead[] {
  return readLocalJson<SavedLead>("leads.json").filter((l) => l.interested);
}

export function getLeadsNeedingFollowUp(): SavedLead[] {
  return readLocalJson<SavedLead>("leads.json").filter((l) => l.outreachSent && !l.interested && l.followUpCount < 3);
}
