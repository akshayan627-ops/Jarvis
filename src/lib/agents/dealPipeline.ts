import { getEnvVar } from "@/lib/server/settings";
import { readLocalJson, writeLocalJson, appendToCsv } from "@/lib/local-store";
import { routeLlm, type LlmMessage } from "@/lib/llm/router";

export type DealStage = "qualified" | "outreach_sent" | "interested" | "demo_booked" | "closed_won";

export interface Deal {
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
  stage: DealStage;
  score: number;
  value: number; // e.g. monthly value 499
  outreachDraft: string;
  mailtoLink?: string;
  receptionistDemoUrl?: string;
  demoMeetingLink?: string;
  demoDate?: string;
  demoTime?: string;
  invoiceId?: string;
  billingCycle?: "monthly" | "annual";
  createdAt: string;
  updatedAt: string;
  notes?: string;
}

export interface Meeting {
  id: string;
  dealId: string;
  businessName: string;
  date: string;
  time: string;
  meetingLink: string;
  status: "scheduled" | "completed" | "cancelled";
  createdAt: string;
}

export interface Invoice {
  id: string;
  dealId: string;
  businessName: string;
  amount: number;
  billingCycle: "monthly" | "annual";
  status: "paid" | "pending" | "draft";
  dueDate: string;
  createdAt: string;
}

// SaaS/AI/software disqualification rules
const DISQUALIFIED_KEYWORDS = [
  "saas", "software", "ai tool", "ai app", "marketing platform",
  "lead gen", "crm software", "automation tool", "no-code platform",
  "dev agency", "web dev agency", "seo software", "course", "bootcamp"
];

export function isQualifiedLocalBusiness(title: string, niche: string, url: string): boolean {
  const combined = `${title} ${niche} ${url}`.toLowerCase();
  
  // Reject SaaS / AI / Software tools
  for (const kw of DISQUALIFIED_KEYWORDS) {
    if (combined.includes(kw)) return false;
  }

  // Domain exclusion
  const domainExclusions = ["github.com", "linkedin.com", "reddit.com", "producthunt.com", "g2.com", "capterra.com", "youtube.com"];
  if (domainExclusions.some((d) => url.toLowerCase().includes(d))) return false;

  return true;
}

export function isDuplicateDeal(email: string, phone: string, existingDeals: Deal[]): boolean {
  const normEmail = email.trim().toLowerCase();
  const normPhone = phone.replace(/\D/g, "");

  return existingDeals.some((d) => {
    const dEmail = (d.email || "").trim().toLowerCase();
    const dPhone = (d.phone || "").replace(/\D/g, "");

    const emailMatch = normEmail.length > 3 && dEmail.length > 3 && normEmail === dEmail;
    const phoneMatch = normPhone.length >= 7 && dPhone.length >= 7 && normPhone === dPhone;

    return emailMatch || phoneMatch;
  });
}

export async function runLeadPipeline(niche: string, location: string, count: number = 5): Promise<{
  deals: Deal[];
  message: string;
}> {
  const apiKey = getEnvVar("TAVILY_API_KEY");
  if (!apiKey) {
    return {
      deals: [],
      message: "TAVILY_API_KEY is required for lead pipeline. Set it in Settings.",
    };
  }

  const existingDeals = readLocalJson<Deal>("deals.json");
  const queries = [
    `local ${niche} services in ${location} official website contact`,
    `best ${niche} practice ${location} phone email`,
  ];

  const candidateDeals: Deal[] = [];

  for (const query of queries) {
    try {
      const resp = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: apiKey,
          query,
          search_depth: "advanced",
          max_results: count + 5,
        }),
      });

      if (!resp.ok) continue;
      const data = await resp.json();
      const results = data.results || [];

      for (const r of results) {
        const title = r.title || "";
        const url = r.url || "";
        const content = r.content || "";

        // Qualify real local business, reject SaaS
        if (!isQualifiedLocalBusiness(title, niche, url)) continue;

        const emailMatch = content.match(/[\w.-]+@[\w.-]+\.\w+/);
        const phoneMatch = content.match(/[\+]?[\d\s\-\(\)]{10,}/);

        const email = emailMatch?.[0] || "";
        const phone = phoneMatch?.[0]?.trim() || "";

        // Deduplicate
        if (isDuplicateDeal(email, phone, existingDeals)) continue;
        if (isDuplicateDeal(email, phone, candidateDeals)) continue;

        const businessName = title.replace(/[-|–—].*/, "").trim() || `${niche} Business`;

        // Draft outreach
        const outreachDraft = await generateOutreachDraft(businessName, niche);

        const newDeal: Deal = {
          id: crypto.randomUUID(),
          businessName,
          niche,
          website: url,
          phone,
          email,
          address: "",
          city: location,
          region: location,
          country: getEnvVar("DEFAULT_LEAD_COUNTRY") || "Canada",
          stage: "qualified",
          score: 80 + (email ? 10 : 0) + (phone ? 10 : 0),
          value: 499,
          outreachDraft,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        candidateDeals.push(newDeal);
        if (candidateDeals.length >= count) break;
      }
    } catch (e) {
      console.error("Deal search error:", e);
    }
  }

  const updatedDeals = [...existingDeals, ...candidateDeals];
  writeLocalJson("deals.json", updatedDeals);

  // Sync to CSV
  for (const deal of candidateDeals) {
    appendToCsv("deals-pipeline.csv", {
      id: deal.id,
      businessName: deal.businessName,
      niche: deal.niche,
      stage: deal.stage,
      email: deal.email,
      phone: deal.phone,
      value: String(deal.value),
      createdAt: deal.createdAt,
    });
  }

  // Webhook sync if configured
  const webhookUrl = getEnvVar("GOOGLE_SHEETS_WEBHOOK_URL");
  if (webhookUrl) {
    for (const deal of candidateDeals) {
      try {
        await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...deal, action: "new_deal" }),
        });
      } catch (err) {
        console.error("Sheets webhook sync error:", err);
      }
    }
  }

  return {
    deals: candidateDeals,
    message: candidateDeals.length > 0
      ? `Qualified ${candidateDeals.length} local ${niche} business deals in ${location}. Stage: qualified.`
      : `No new qualified local ${niche} businesses found in ${location}.`,
  };
}

async function generateOutreachDraft(businessName: string, niche: string): Promise<string> {
  try {
    const messages: LlmMessage[] = [
      {
        role: "system",
        content: "You are CallPilotAI's lead outreach strategist. Write a short, compelling cold outreach email (under 120 words) offering 24/7 AI receptionist services for missed call capture. Mention how many lost bookings local businesses save with AI.",
      },
      {
        role: "user",
        content: `Draft outreach for ${businessName}, a local ${niche} practice/business.`,
      },
    ];
    const res = await routeLlm(messages);
    return res.text;
  } catch {
    return `Hi ${businessName} Team,\n\nDid you know local ${niche} practices miss up to 25% of incoming phone calls after hours? CallPilotAI provides a 24/7 AI receptionist that answers every call, schedules appointments, and handles FAQs.\n\nCan I show you a 2-minute interactive demo?\n\nBest regards,\nCallPilotAI Team`;
  }
}

export function sendOutreach(dealId: string): { deal: Deal; mailtoLink: string } {
  const deals = readLocalJson<Deal>("deals.json");
  const deal = deals.find((d) => d.id === dealId);
  if (!deal) throw new Error("Deal not found");

  deal.stage = "outreach_sent";
  deal.updatedAt = new Date().toISOString();

  const subject = encodeURIComponent(`Never miss a client call — AI Receptionist for ${deal.businessName}`);
  const body = encodeURIComponent(deal.outreachDraft);
  const mailtoLink = `mailto:${deal.email || "client@example.com"}?subject=${subject}&body=${body}`;
  deal.mailtoLink = mailtoLink;

  writeLocalJson("deals.json", deals);
  return { deal, mailtoLink };
}

export function markInterested(dealId: string): Deal {
  const deals = readLocalJson<Deal>("deals.json");
  const deal = deals.find((d) => d.id === dealId);
  if (!deal) throw new Error("Deal not found");

  deal.stage = "interested";
  const dashboardUrl = getEnvVar("CALLPILOT_DASHBOARD_URL") || "https://callpilot.ai/demo";
  deal.receptionistDemoUrl = `${dashboardUrl}?client=${encodeURIComponent(deal.businessName)}`;
  deal.updatedAt = new Date().toISOString();

  writeLocalJson("deals.json", deals);
  return deal;
}

export function bookDemo(dealId: string, date: string, time: string): { deal: Deal; meeting: Meeting } {
  const deals = readLocalJson<Deal>("deals.json");
  const deal = deals.find((d) => d.id === dealId);
  if (!deal) throw new Error("Deal not found");

  deal.stage = "demo_booked";
  deal.demoDate = date;
  deal.demoTime = time;

  const linkTemplate = getEnvVar("MEETING_LINK_TEMPLATE") || "https://meet.google.com/callpilot-demo-{id}";
  const meetingLink = linkTemplate.replace("{id}", deal.id.slice(0, 8));
  deal.demoMeetingLink = meetingLink;
  deal.updatedAt = new Date().toISOString();

  writeLocalJson("deals.json", deals);

  const meeting: Meeting = {
    id: crypto.randomUUID(),
    dealId: deal.id,
    businessName: deal.businessName,
    date,
    time,
    meetingLink,
    status: "scheduled",
    createdAt: new Date().toISOString(),
  };

  const meetings = readLocalJson<Meeting>("meetings.json");
  meetings.push(meeting);
  writeLocalJson("meetings.json", meetings);

  return { deal, meeting };
}

export function closeDeal(dealId: string, billingCycle: "monthly" | "annual" = "monthly", amount: number = 499): {
  deal: Deal;
  invoice: Invoice;
} {
  const deals = readLocalJson<Deal>("deals.json");
  const deal = deals.find((d) => d.id === dealId);
  if (!deal) throw new Error("Deal not found");

  deal.stage = "closed_won";
  deal.value = billingCycle === "annual" ? amount * 10 : amount;
  deal.billingCycle = billingCycle;
  deal.updatedAt = new Date().toISOString();

  const invoice: Invoice = {
    id: `INV-${Math.floor(100000 + Math.random() * 900000)}`,
    dealId: deal.id,
    businessName: deal.businessName,
    amount: deal.value,
    billingCycle,
    status: "paid",
    dueDate: new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0],
    createdAt: new Date().toISOString(),
  };

  deal.invoiceId = invoice.id;
  writeLocalJson("deals.json", deals);

  const invoices = readLocalJson<Invoice>("invoices.json");
  invoices.push(invoice);
  writeLocalJson("invoices.json", invoices);

  // Sync to Sheets
  const webhookUrl = getEnvVar("GOOGLE_SHEETS_WEBHOOK_URL");
  if (webhookUrl) {
    fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...deal, invoiceId: invoice.id, action: "closed_won" }),
    }).catch((e) => console.error("Sheets webhook sync error:", e));
  }

  return { deal, invoice };
}

export function getDeals(): Deal[] {
  return readLocalJson<Deal>("deals.json");
}

export function getMeetings(): Meeting[] {
  return readLocalJson<Meeting>("meetings.json");
}

export function getInvoices(): Invoice[] {
  return readLocalJson<Invoice>("invoices.json");
}
