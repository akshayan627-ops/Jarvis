import { findLeads, sendFollowUp, markLeadInterested, getLeads } from "@/lib/agents/lead";
import { tavilyResearch } from "@/lib/agents/research";
import { auditWebsite } from "@/lib/agents/websiteAuditor";
import { createContentProject, getPublishingInstructions } from "@/lib/agents/content";
import { generateBriefing, getBriefingData } from "@/lib/agents/briefing";
import { routeLlm, type LlmMessage } from "@/lib/llm/router";
import { readLocalJson, writeLocalJson } from "@/lib/local-store";

// ─── Agent Types ───
export type AgentType = "lead" | "followup" | "content" | "research" | "audit" | "briefing" | "email" | "revenue" | "chat";

export interface AgentTask {
  type: AgentType;
  params: Record<string, unknown>;
  priority: "low" | "medium" | "high" | "urgent";
  status: "pending" | "running" | "completed" | "failed";
  result?: unknown;
  error?: string;
  createdAt: string;
}

export interface AutopilotConfig {
  enabled: boolean;
  leadSearchEnabled: boolean;
  leadSearchNiche: string;
  leadSearchLocation: string;
  leadSearchCount: number;
  leadSearchIntervalMinutes: number;
  followUpEnabled: boolean;
  followUpIntervalHours: number;
  contentEnabled: boolean;
  contentTopic: string;
  contentPlatform: string;
  contentIntervalDays: number;
  briefingEnabled: boolean;
  lastLeadSearch: string | null;
  lastFollowUp: string | null;
  lastContent: string | null;
  lastBriefing: string | null;
}

export function getAutopilotConfig(): AutopilotConfig {
  const saved = readLocalJson<AutopilotConfig>("autopilot-config.json");
  if (saved.length > 0) return saved[0];
  // Default config
  const config: AutopilotConfig = {
    enabled: false,
    leadSearchEnabled: true,
    leadSearchNiche: "dental",
    leadSearchLocation: "Canada",
    leadSearchCount: 10,
    leadSearchIntervalMinutes: 360, // 6 hours
    followUpEnabled: true,
    followUpIntervalHours: 24,
    contentEnabled: false,
    contentTopic: "AI",
    contentPlatform: "youtube",
    contentIntervalDays: 7,
    briefingEnabled: true,
    lastLeadSearch: null,
    lastFollowUp: null,
    lastContent: null,
    lastBriefing: null,
  };
  writeLocalJson("autopilot-config.json", [config]);
  return config;
}

export function saveAutopilotConfig(config: AutopilotConfig) {
  writeLocalJson("autopilot-config.json", [config]);
}

// ─── Fast Intent Detection (no LLM needed) ───
export function detectIntent(message: string): { intent: string; params: Record<string, unknown>; confidence: number } {
  const lower = message.toLowerCase().trim();

  // Webcam
  if (/\b(camera|webcam|look at)\b/.test(lower)) {
    const turnOn = !/\b(off|stop|close|disable)\b/.test(lower);
    return { intent: turnOn ? "webcam_on" : "webcam_off", params: {}, confidence: 0.95 };
  }

  // Find leads
  if (/\b(find|search|get|look for)\b.*\b(lead|business|client|customer|prospect)\b/.test(lower) || /\b(lead|business|client)\b.*\b(find|search|get)\b/.test(lower)) {
    const countMatch = lower.match(/(\d+)/);
    const nicheMatch = lower.match(/(\d+)\s+(.+?)(?:\s+in\s+|\s+around\s+|\s+near\s+|\s+at\s+)(.+)/)
      || lower.match(/(?:find|search|get)\s+(?:me\s+)?(?:some\s+)?(\w+)(?:\s+in\s+|\s+around\s+)(.+)/);
    return {
      intent: "find_leads",
      params: {
        niche: nicheMatch?.[2] || nicheMatch?.[1] || "services",
        location: nicheMatch?.[3] || process.env.DEFAULT_LEAD_REGION || "Canada",
        count: parseInt(countMatch?.[1] || "10"),
      },
      confidence: 0.9,
    };
  }

  // Follow-up
  if (/\b(follow\s?up|followup|check\s?in|nudge|reach\s?out)\b/.test(lower)) {
    return { intent: "follow_up", params: {}, confidence: 0.9 };
  }

  // Interested
  if (/\b(interested|not\s?interested|hot\s?lead|warm\s?lead)\b/.test(lower)) {
    return { intent: "mark_lead", params: { interested: !lower.includes("not") }, confidence: 0.85 };
  }

  // Briefing
  if (/\b(briefing|debrief|status|how\s+(are|is)\s+(my|the)\s+(business|lead|receptionist|content))\b/.test(lower) || /\b(what'?s\s+the\s+status|business\s+update)\b/.test(lower)) {
    return { intent: "briefing", params: {}, confidence: 0.9 };
  }

  // Content creation
  if (/\b(create|make|generate|write)\s+(a\s+)?(video|content|post|reel|script|tiktok|youtube)\b/.test(lower) || /\b(viral\s+video|content\s+idea)\b/.test(lower)) {
    const topic = message.replace(/(?:create|make|generate|write|about|a|video|content|post|reel|script|for|viral)/gi, "").trim();
    const platformMatch = lower.match(/\b(youtube|tiktok|instagram|twitter|linkedin|all)\b/);
    return {
      intent: "create_content",
      params: { topic, platform: platformMatch?.[1] || "youtube" },
      confidence: 0.9,
    };
  }

  // Research
  if (/\b(research|look\s?up|search\s+for|investigate|find\s+out)\b/.test(lower)) {
    const query = message.replace(/(?:research|look\s?up|search\s+for|investigate|find\s+out|about|on|for)/gi, "").trim();
    return { intent: "research", params: { query }, confidence: 0.85 };
  }

  // Website audit
  if (/\b(audit|review|analyze|check)\b/.test(lower) && /\b(website|site|url|page|\.com|\.ca|\.io)\b/.test(lower)) {
    const urlMatch = message.match(/https?:\/\/[^\s]+|[a-z0-9-]+\.[a-z]{2,}/i);
    return { intent: "audit", params: { url: urlMatch?.[0] || "" }, confidence: 0.85 };
  }

  // Show leads
  if (/\b(show|list|display|view)\s+(my\s+)?(lead|prospect|client|customer)\b/.test(lower)) {
    return { intent: "show_leads", params: {}, confidence: 0.9 };
  }

  // Show content
  if (/\b(show|list|display|view)\s+(my\s+)?(content|video|project|post)\b/.test(lower)) {
    return { intent: "show_content", params: {}, confidence: 0.9 };
  }

  // Email outreach
  if (/\b(send|email|outreach|compose)\b/.test(lower) && /\b(email|outreach|message|draft)\b/.test(lower)) {
    return { intent: "email_outreach", params: {}, confidence: 0.8 };
  }

  // Autopilot
  if (/\b(autopilot|auto\s?pilot|automate|background)\b/.test(lower)) {
    const turnOn = !/\b(off|stop|disable|pause)\b/.test(lower);
    return { intent: "autopilot", params: { enabled: turnOn }, confidence: 0.9 };
  }

  return { intent: "chat", params: {}, confidence: 0.3 };
}

// ─── Execute Agent Task ───
export async function executeAgentTask(task: AgentTask): Promise<AgentTask> {
  task.status = "running";
  try {
    switch (task.type) {
      case "lead": {
        const result = await findLeads(
          String(task.params.niche || "services"),
          String(task.params.location || process.env.DEFAULT_LEAD_REGION || "Canada"),
          Number(task.params.count || 10)
        );
        task.result = result;
        break;
      }
      case "followup": {
        const leads = getLeads();
        const needsFollowUp = leads.filter((l) => l.outreachSent && !l.interested && l.followUpCount < 3);
        const results = [];
        for (const lead of needsFollowUp.slice(0, 10)) {
          const r = await sendFollowUp(lead.id);
          results.push(r);
        }
        task.result = { followUpsSent: results.length, results };
        break;
      }
      case "content": {
        const project = await createContentProject({
          topic: String(task.params.topic || "AI"),
          platform: String(task.params.platform || "youtube"),
          type: "video",
        });
        task.result = project;
        break;
      }
      case "research": {
        const result = await tavilyResearch(String(task.params.query || ""));
        task.result = result;
        break;
      }
      case "audit": {
        const result = await auditWebsite(String(task.params.url || ""));
        task.result = result;
        break;
      }
      case "briefing": {
        const result = await generateBriefing();
        task.result = { briefing: result };
        break;
      }
      case "email": {
        // Generate mailto link for outreach
        const leads = getLeads();
        const unsent = leads.filter((l) => l.email && !l.outreachSent);
        if (unsent.length > 0) {
          const lead = unsent[0];
          const subject = encodeURIComponent(`AI Receptionist for ${lead.businessName}`);
          const body = encodeURIComponent(lead.outreachDraft || `Hi ${lead.businessName},\n\nI help businesses never miss a call with our AI receptionist service. Would you be open to a quick demo?\n\nBest,\nCallPilotAI Team`);
          task.result = { mailtoLink: `mailto:${lead.email}?subject=${subject}&body=${body}`, lead };
        } else {
          task.result = { message: "No unsent outreach emails found." };
        }
        break;
      }
      default:
        task.result = { message: "Unknown task type" };
    }
    task.status = "completed";
  } catch (error) {
    task.status = "failed";
    task.error = error instanceof Error ? error.message : "Unknown error";
  }
  return task;
}

// ─── Run Autopilot Cycle ───
export async function runAutopilotCycle(): Promise<AgentTask[]> {
  const config = getAutopilotConfig();
  if (!config.enabled) return [];

  const now = new Date();
  const tasks: AgentTask[] = [];

  // Lead search
  if (config.leadSearchEnabled) {
    const lastSearch = config.lastLeadSearch ? new Date(config.lastLeadSearch) : null;
    const minutesSinceLastSearch = lastSearch ? (now.getTime() - lastSearch.getTime()) / 60000 : Infinity;
    if (minutesSinceLastSearch >= config.leadSearchIntervalMinutes) {
      tasks.push({
        type: "lead",
        params: { niche: config.leadSearchNiche, location: config.leadSearchLocation, count: config.leadSearchCount },
        priority: "high",
        status: "pending",
        createdAt: now.toISOString(),
      });
      config.lastLeadSearch = now.toISOString();
    }
  }

  // Follow-ups
  if (config.followUpEnabled) {
    const lastFollowUp = config.lastFollowUp ? new Date(config.lastFollowUp) : null;
    const hoursSinceLastFollowUp = lastFollowUp ? (now.getTime() - lastFollowUp.getTime()) / 3600000 : Infinity;
    if (hoursSinceLastFollowUp >= config.followUpIntervalHours) {
      tasks.push({
        type: "followup",
        params: {},
        priority: "medium",
        status: "pending",
        createdAt: now.toISOString(),
      });
      config.lastFollowUp = now.toISOString();
    }
  }

  // Briefing
  if (config.briefingEnabled) {
    const lastBriefing = config.lastBriefing ? new Date(config.lastBriefing) : null;
    const today = now.toDateString();
    if (!lastBriefing || lastBriefing.toDateString() !== today) {
      tasks.push({
        type: "briefing",
        params: {},
        priority: "low",
        status: "pending",
        createdAt: now.toISOString(),
      });
      config.lastBriefing = now.toISOString();
    }
  }

  // Execute all tasks
  const results: AgentTask[] = [];
  for (const task of tasks) {
    results.push(await executeAgentTask(task));
  }

  // Save updated config
  saveAutopilotConfig(config);

  // Save autopilot log
  const log = readLocalJson<AgentTask>("autopilot-log.json");
  log.push(...results);
  writeLocalJson("autopilot-log.json", log.slice(-100)); // Keep last 100

  return results;
}
