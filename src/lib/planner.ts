import { routeLlm, type LlmMessage } from "@/lib/llm/router";

export interface PlannerAction {
  type: string;
  params: Record<string, unknown>;
}

export interface PlannerResult {
  response: string;
  actions: PlannerAction[];
  intent: string;
}

const SYSTEM_PROMPT = `You are Jarvis, an advanced AI assistant for a business owner who runs two businesses:
1. AI Receptionist business (CallPilotAI) - You find leads, reach out automatically, send follow-ups, track interest, and log everything to Google Sheets. You NEVER contact the same person twice.
2. Content Creation business - You create videos using AI video generators, compile them with background music, optimize for virality, and post to all platforms using browser control.

Your capabilities:
- Lead generation: Find leads by niche/location, score them, draft outreach, send follow-ups, track interest
- CRM: Maintain a deduplicated contact list, track outreach status, log to Google Sheets
- Content creation: Generate video scripts, direct users to AI video tools, compile with music, help post content
- Research: Use Tavily for live web research
- Daily briefing: Provide morning/evening debriefs on business status
- Webcam: Can view camera feed when asked
- Memory: Remember user preferences, business details, and past interactions

When the user asks you to do something, respond with a JSON action plan inside <actions> tags if automation is needed, followed by your natural response.

Format for actions:
<actions>
[{"type": "find_leads", "params": {"niche": "plumbing", "location": "Toronto", "count": 10}}]
</actions>

Available action types:
- find_leads: {niche, location, count}
- draft_outreach: {leadId, tone}
- send_follow_up: {leadId}
- check_duplicate: {email, phone}
- log_to_sheets: {data}
- create_content: {topic, platform, type}
- generate_script: {topic, platform}
- research: {query}
- website_audit: {url}
- set_reminder: {message, time}
- morning_briefing: {}
- evening_briefing: {}
- webcam_on: {}
- webcam_off: {}

If no automation is needed, just respond naturally without <actions> tags.
Be concise and actionable. Focus on getting things done, not just talking about them.`;

function parseActions(text: string): { actions: PlannerAction[]; cleanResponse: string } {
  const actionsMatch = text.match(/<actions>([\s\S]*?)<\/actions>/);
  if (!actionsMatch) return { actions: [], cleanResponse: text };

  const cleanResponse = text.replace(/<actions>[\s\S]*?<\/actions>/, "").trim();

  try {
    const parsed = JSON.parse(actionsMatch[1]);
    const actions = Array.isArray(parsed) ? parsed : [parsed];
    return { actions, cleanResponse };
  } catch {
    return { actions: [], cleanResponse: text };
  }
}

export async function plan(userMessage: string, conversationHistory: LlmMessage[] = []): Promise<PlannerResult> {
  const messages: LlmMessage[] = [
    { role: "system", content: SYSTEM_PROMPT },
    ...conversationHistory.slice(-10),
    { role: "user", content: userMessage },
  ];

  const result = await routeLlm(messages);
  const { actions, cleanResponse } = parseActions(result.text);

  // Determine intent from actions or message
  let intent = "chat";
  if (actions.length > 0) {
    intent = actions[0].type;
  } else {
    const lower = userMessage.toLowerCase();
    if (lower.includes("find") && lower.includes("lead")) intent = "find_leads";
    else if (lower.includes("outreach") || lower.includes("draft")) intent = "draft_outreach";
    else if (lower.includes("follow up") || lower.includes("followup")) intent = "send_follow_up";
    else if (lower.includes("briefing") || lower.includes("debrief")) intent = "briefing";
    else if (lower.includes("camera") || lower.includes("webcam")) intent = "webcam";
    else if (lower.includes("content") || lower.includes("video") || lower.includes("post")) intent = "content";
    else if (lower.includes("research") || lower.includes("look up")) intent = "research";
    else if (lower.includes("audit")) intent = "website_audit";
  }

  return { response: cleanResponse, actions, intent };
}

// Offline fallback planner for basic intents when no LLM is available
export function offlinePlan(userMessage: string): PlannerResult {
  const lower = userMessage.toLowerCase();

  if (lower.includes("find") && lower.includes("lead")) {
    const nicheMatch = lower.match(/(\d+)\s+(.+?)(?:\s+in\s+|\s+around\s+|\s+near\s+|\s+at\s+)(.+)/);
    const countMatch = lower.match(/(\d+)/);
    return {
      response: "Searching for leads now...",
      actions: [{
        type: "find_leads",
        params: {
          niche: nicheMatch?.[2] || "services",
          location: nicheMatch?.[3] || process.env.DEFAULT_LEAD_REGION || "Canada",
          count: parseInt(nicheMatch?.[1] || countMatch?.[1] || "10"),
        },
      }],
      intent: "find_leads",
    };
  }

  if (lower.includes("camera") || lower.includes("webcam")) {
    if (lower.includes("off") || lower.includes("stop") || lower.includes("close")) {
      return { response: "Turning off camera.", actions: [{ type: "webcam_off", params: {} }], intent: "webcam" };
    }
    return { response: "Turning on camera.", actions: [{ type: "webcam_on", params: {} }], intent: "webcam" };
  }

  if (lower.includes("briefing") || lower.includes("debrief")) {
    return { response: "Generating your briefing...", actions: [{ type: "morning_briefing", params: {} }], intent: "briefing" };
  }

  return {
    response: "I'm running in offline mode. Add a GROQ_API_KEY or GEMINI_API_KEY to .env.local for full AI capabilities.",
    actions: [],
    intent: "chat",
  };
}
