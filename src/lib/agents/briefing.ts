import { readLocalJson } from "@/lib/local-store";
import { routeLlm, type LlmMessage } from "@/lib/llm/router";

interface SavedLead {
  id: string;
  businessName: string;
  niche: string;
  status: string;
  interested: boolean;
  outreachSent: boolean;
  followUpCount: number;
  score: number;
  createdAt: string;
}

interface ContentProject {
  id: string;
  title: string;
  status: string;
  platform: string;
  createdAt: string;
}

export interface BriefingData {
  timeOfDay: "morning" | "evening";
  totalLeads: number;
  newLeadsToday: number;
  interestedLeads: number;
  leadsNeedingFollowUp: number;
  totalOutreachSent: number;
  activeContentProjects: number;
  publishedContent: number;
  pendingContent: number;
  topNiches: string[];
  recentActivity: string[];
}

export function getBriefingData(): BriefingData {
  const now = new Date();
  const today = now.toISOString().split("T")[0];
  const timeOfDay = now.getHours() < 12 ? "morning" : "evening";

  const leads = readLocalJson<SavedLead>("leads.json");
  const projects = readLocalJson<ContentProject>("content-projects.json");

  const newLeadsToday = leads.filter((l) => l.createdAt.startsWith(today)).length;
  const interestedLeads = leads.filter((l) => l.interested).length;
  const leadsNeedingFollowUp = leads.filter((l) => l.outreachSent && !l.interested && l.followUpCount < 3).length;
  const totalOutreachSent = leads.filter((l) => l.outreachSent).length;
  const activeContent = projects.filter((p) => ["draft", "generating", "editing"].includes(p.status)).length;
  const publishedContent = projects.filter((p) => p.status === "published").length;
  const pendingContent = projects.filter((p) => p.status === "ready").length;

  // Top niches
  const nicheCounts: Record<string, number> = {};
  leads.forEach((l) => {
    if (l.niche) nicheCounts[l.niche] = (nicheCounts[l.niche] || 0) + 1;
  });
  const topNiches = Object.entries(nicheCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([n]) => n);

  // Recent activity
  const recentActivity: string[] = [];
  leads
    .filter((l) => l.createdAt.startsWith(today))
    .slice(0, 5)
    .forEach((l) => {
      recentActivity.push(`New lead: ${l.businessName} (${l.niche}) - Score: ${l.score}`);
    });
  leads
    .filter((l) => l.interested)
    .slice(0, 3)
    .forEach((l) => {
      recentActivity.push(`🎯 Interested: ${l.businessName}`);
    });
  projects
    .filter((p) => p.status === "published")
    .slice(0, 3)
    .forEach((p) => {
      recentActivity.push(`📤 Published: ${p.title}`);
    });

  return {
    timeOfDay,
    totalLeads: leads.length,
    newLeadsToday,
    interestedLeads,
    leadsNeedingFollowUp,
    totalOutreachSent,
    activeContentProjects: activeContent,
    publishedContent,
    pendingContent,
    topNiches,
    recentActivity,
  };
}

export async function generateBriefing(): Promise<string> {
  const data = getBriefingData();
  const greeting = data.timeOfDay === "morning"
    ? "Good morning! Here's your daily briefing to start the day."
    : "Good evening! Here's your end-of-day debrief.";

  const rawBriefing = `${greeting}

📊 AI RECEPTIONIST BUSINESS:
- Total leads in CRM: ${data.totalLeads}
- New leads today: ${data.newLeadsToday}
- Interested leads: ${data.interestedLeads}
- Leads needing follow-up: ${data.leadsNeedingFollowUp}
- Total outreach sent: ${data.totalOutreachSent}
${data.topNiches.length > 0 ? `- Top niches: ${data.topNiches.join(", ")}` : ""}

🎬 CONTENT CREATION BUSINESS:
- Active projects: ${data.activeContentProjects}
- Published content: ${data.publishedContent}
- Ready to publish: ${data.pendingContent}

${data.recentActivity.length > 0 ? `📋 RECENT ACTIVITY:\n${data.recentActivity.map((a) => `  • ${a}`).join("\n")}` : "No recent activity today."}

${data.leadsNeedingFollowUp > 0 ? `⚠️ ACTION NEEDED: ${data.leadsNeedingFollowUp} leads need follow-up today.` : ""}
${data.pendingContent > 0 ? `📤 READY TO PUBLISH: ${data.pendingContent} content pieces awaiting publishing.` : ""}`;

  // Try to enhance with AI
  try {
    const messages: LlmMessage[] = [
      {
        role: "system",
        content: "You are Jarvis, an AI business assistant. Take the raw briefing data and turn it into a concise, actionable summary. Be specific about what the user should do today. Keep it under 200 words.",
      },
      { role: "user", content: rawBriefing },
    ];
    const result = await routeLlm(messages);
    return result.text;
  } catch {
    return rawBriefing;
  }
}
