import { getEnvVar } from "@/lib/server/settings";
import { readLocalJson, writeLocalJson, appendToCsv } from "@/lib/local-store";
import { routeLlm, type LlmMessage } from "@/lib/llm/router";

export interface LeadCandidate {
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

export interface SavedLead {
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
const BLOCKED_DOMAINS = [
  "linkedin.com", "youtube.com", "yelp.com", "facebook.com", "instagram.com",
  "twitter.com", "tiktok.com", "wikipedia.org", "reddit.com", "medium.com",
  "quora.com", "github.com", "producthunt.com", "g2.com", "capterra.com", "softwareadvice.com"
];

// Blocked keywords for SaaS/AI tool disqualification
const SAAS_DISQUALIFIERS = [
  "ai tool", "software", "tutorial", "course", "saas", "lead gen", "crm software",
  "marketing platform", "automation tool", "no-code platform", "developer", "bootcamp"
];

function isBlockedResult(title: string, url: string): boolean {
  const lowerTitle = title.toLowerCase();
  const lowerUrl = url.toLowerCase();
  if (BLOCKED_DOMAINS.some((d) => lowerUrl.includes(d))) return true;
  if (SAAS_DISQUALIFIERS.some((k) => lowerTitle.includes(k))) return true;
  return false;
}

function scoreLead(lead: LeadCandidate): number {
  let score = 50;
  if (lead.email) score += 15;
  if (lead.phone) score += 15;
  if (lead.website && lead.website.includes("://")) score += 10;
  if (lead.address) score += 5;
  if (lead.city) score += 5;
  return Math.min(score, 100);
}

/**
 * Design Decision #6: Check by email AND phone before adding.
 */
export function isDuplicateLead(email: string, phone: string, existing: SavedLead[]): boolean {
  const normEmail = email.trim().toLowerCase();
  const normPhone = phone.replace(/\D/g, "");

  return existing.some((l) => {
    const lEmail = (l.email || "").trim().toLowerCase();
    const lPhone = (l.phone || "").replace(/\D/g, "");

    const emailMatch = normEmail.length > 3 && lEmail.length > 3 && normEmail === lEmail;
    const phoneMatch = normPhone.length >= 7 && lPhone.length >= 7 && normPhone === lPhone;

    return emailMatch || phoneMatch;
  });
}

export async function findLeads(niche: string, location: string, count: number): Promise<{ leads: SavedLead[]; message: string }> {
  const apiKey = getEnvVar("TAVILY_API_KEY");
  if (!apiKey) {
    return {
      leads: [],
      message: "TAVILY_API_KEY is required for lead search. Add it in Settings to unlock real lead discovery.",
    };
  }

  const existing = readLocalJson<SavedLead>("leads.json");
  const queries = [
    `local ${niche} services in ${location} official website`,
    `best ${niche} practice ${location} contact phone email`,
    `local ${niche} business ${location}`,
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
          exclude_domains: BLOCKED_DOMAINS,
        }),
      });

      if (!resp.ok) continue;
      const data = await resp.json();
      const results = data.results || [];

      for (const r of results) {
        if (isBlockedResult(r.title || "", r.url || "")) continue;

        const content = r.content || "";
        const emailMatch = content.match(/[\w.-]+@[\w.-]+\.\w+/);
        const phoneMatch = content.match(/[\+]?[\d\s\-\(\)]{10,}/);

        allCandidates.push({
          name: r.title?.replace(/[-|–—].*/, "").trim() || "Unknown Local Business",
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
    const score = scoreLead(candidate);
    if (score < 40) continue;

    const email = candidate.email || "";
    const phone = candidate.phone || "";

    // Design Decision #6: Deduplicate by email AND phone
    if (isDuplicateLead(email, phone, existing)) continue;
    if (isDuplicateLead(email, phone, newLeads)) continue;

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
      country: getEnvVar("DEFAULT_LEAD_COUNTRY") || "Canada",
      source: "tavily",
      score,
      status: "new",
      outreachDraft,
      outreachSent: false,
      outreachType: email ? "email" : phone ? "sms" : "call",
      interested: false,
      followUpCount: 0,
      tags: "ai-found,qualified-local",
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
  const webhookUrl = getEnvVar("GOOGLE_SHEETS_WEBHOOK_URL");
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
    ? `Qualified ${newLeads.length} local ${niche} business leads in ${location}. CRM updated, outreach drafts created, ${webhookUrl ? "Google Sheets synced" : "CSV saved"}.`
    : `No new qualified ${niche} leads found in ${location}.`;

  return { leads: newLeads, message };
}

async function generateOutreachDraft(lead: LeadCandidate, niche: string): Promise<string> {
  try {
    const messages: LlmMessage[] = [
      {
        role: "system",
        content: "You are a professional outreach writer for CallPilotAI, an AI receptionist service. Write a short, personalized outreach email (under 120 words) to a local business offering 24/7 AI receptionist services for missed calls. Be friendly, professional, and invite them for a demo.",
      },
      {
        role: "user",
        content: `Write outreach for ${lead.name} (${niche} business).`,
      },
    ];
    const result = await routeLlm(messages);
    return result.text;
  } catch {
    return `Hi ${lead.name} Team,\n\nI help local ${niche} businesses ensure they never lose a client to missed calls with our 24/7 AI receptionist service. Would you be open to a quick 2-minute demo?\n\nBest,\nCallPilotAI Team`;
  }
}

export async function sendFollowUp(leadId: string): Promise<{ success: boolean; message: string }> {
  const leads = readLocalJson<SavedLead>("leads.json");
  const lead = leads.find((l) => l.id === leadId);
  if (!lead) return { success: false, message: "Lead not found" };
  if (lead.outreachSent && lead.followUpCount >= 3) {
    return { success: false, message: "Maximum follow-ups reached for this lead" };
  }

  try {
    const messages: LlmMessage[] = [
      {
        role: "system",
        content: "Write a brief, friendly follow-up email (under 90 words) for a local business lead about AI receptionist services. Offer two specific times for a quick call.",
      },
      {
        role: "user",
        content: `Follow up with ${lead.businessName} (${lead.niche}). Follow-up #${lead.followUpCount + 1}.`,
      },
    ];
    const result = await routeLlm(messages);
    lead.outreachDraft = result.text;
  } catch {
    lead.outreachDraft = `Hi ${lead.businessName}, following up on my note regarding our AI receptionist service for ${lead.niche} businesses. Do you have 5 minutes this Tuesday or Wednesday?`;
  }

  lead.followUpCount++;
  lead.lastFollowUpDate = new Date().toISOString();
  lead.updatedAt = new Date().toISOString();
  writeLocalJson("leads.json", leads);

  const webhookUrl = getEnvVar("GOOGLE_SHEETS_WEBHOOK_URL");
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

  return { success: true, message: `Follow-up #${lead.followUpCount} drafted for ${lead.businessName}.` };
}

export async function markLeadInterested(leadId: string, interested: boolean): Promise<{ success: boolean; message: string }> {
  const leads = readLocalJson<SavedLead>("leads.json");
  const lead = leads.find((l) => l.id === leadId);
  if (!lead) return { success: false, message: "Lead not found" };

  lead.interested = interested;
  lead.status = interested ? "interested" : "not_interested";
  lead.updatedAt = new Date().toISOString();
  writeLocalJson("leads.json", leads);

  const webhookUrl = getEnvVar("GOOGLE_SHEETS_WEBHOOK_URL");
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
