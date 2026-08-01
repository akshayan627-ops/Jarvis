import { NextRequest, NextResponse } from "next/server";
import { detectIntent, executeAgentTask, type AgentTask } from "@/lib/agents/orchestrator";
import { findLeads, sendFollowUp, markLeadInterested, getLeads } from "@/lib/agents/lead";
import { tavilyResearch } from "@/lib/agents/research";
import { auditWebsite } from "@/lib/agents/websiteAuditor";
import { createContentProject, getPublishingInstructions } from "@/lib/agents/content";
import { generateBriefing } from "@/lib/agents/briefing";
import { streamLlm, routeLlm, type LlmMessage } from "@/lib/llm/router";
import { getAutopilotConfig, saveAutopilotConfig } from "@/lib/agents/orchestrator";

const SYSTEM_PROMPT = `You are Jarvis, an AI business assistant. You are fast, concise, and action-oriented.

The user runs two businesses:
1. AI Receptionist (CallPilotAI) — You find leads, draft outreach, send follow-ups, track interest, log to Google Sheets, NEVER contact same person twice.
2. Content Creation — You create video scripts, compile content, help post to all platforms.

Rules:
- Be concise. 1-3 sentences max unless asked for details.
- Lead with the action or result, not the explanation.
- If you did something, say what you did. Don't explain how.
- Use numbers and specifics.
- Never say "I would" or "I could" — just do it.
- If you can't do something, say what's needed to make it work.`;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { message, stream: wantsStream } = body;
    if (!message?.trim()) return NextResponse.json({ error: "Message is required" }, { status: 400 });

    const lower = message.toLowerCase().trim();

    // ─── Webcam (instant, no LLM) ───
    if (/\b(camera|webcam|look at)\b/.test(lower)) {
      const turnOn = !/\b(off|stop|close|disable)\b/.test(lower);
      return NextResponse.json({
        response: turnOn ? "Camera on." : "Camera off.",
        action: turnOn ? "webcam_on" : "webcam_off",
        intent: "webcam",
      });
    }

    // ─── Fast intent detection (no LLM needed) ───
    const detection = detectIntent(message);

    // Lead generation
    if (detection.intent === "find_leads" && detection.confidence > 0.8) {
      const { niche, location, count } = detection.params;
      const result = await findLeads(String(niche), String(location), Number(count));
      return NextResponse.json({
        response: result.message,
        leads: result.leads,
        intent: "find_leads",
      });
    }

    // Follow-ups
    if (detection.intent === "follow_up" && detection.confidence > 0.8) {
      const leadsNeedingFollowUp = getLeads().filter((l) => l.outreachSent && !l.interested && l.followUpCount < 3);
      if (leadsNeedingFollowUp.length === 0) {
        return NextResponse.json({ response: "All caught up. No leads need follow-ups right now.", intent: "follow_up" });
      }
      const results = [];
      for (const lead of leadsNeedingFollowUp.slice(0, 5)) {
        results.push(await sendFollowUp(lead.id));
      }
      return NextResponse.json({
        response: `Drafted ${results.length} follow-ups. Review before sending.`,
        followUps: results,
        intent: "follow_up",
      });
    }

    // Briefing
    if (detection.intent === "briefing" && detection.confidence > 0.8) {
      const briefing = await generateBriefing();
      return NextResponse.json({ response: briefing, intent: "briefing" });
    }

    // Research
    if (detection.intent === "research" && detection.confidence > 0.8) {
      const query = String(detection.params.query || message);
      const result = await tavilyResearch(query);
      return NextResponse.json({ response: result.summary, research: result, intent: "research" });
    }

    // Website audit
    if (detection.intent === "audit" && detection.confidence > 0.8) {
      const result = await auditWebsite(String(detection.params.url || ""));
      return NextResponse.json({
        response: `Audit: ${result.url} — Score ${result.score}/100. CallPilotAI opportunity: ${result.opportunity}.`,
        audit: result,
        intent: "audit",
      });
    }

    // Content creation
    if (detection.intent === "create_content" && detection.confidence > 0.8) {
      const project = await createContentProject({
        topic: String(detection.params.topic || "AI"),
        platform: String(detection.params.platform || "youtube"),
        type: "video",
      });
      return NextResponse.json({
        response: `Created "${project.title}" — ${project.platform} script ready. ${project.script ? "Script generated." : "Add an AI provider to generate scripts."}`,
        project,
        intent: "content",
      });
    }

    // Show leads
    if (detection.intent === "show_leads") {
      const leads = getLeads();
      return NextResponse.json({
        response: leads.length > 0 ? `${leads.length} leads in CRM. ${leads.filter((l) => l.interested).length} interested, ${leads.filter((l) => l.outreachSent && !l.interested && l.followUpCount < 3).length} need follow-up.` : "No leads yet. Say 'find leads' to get started.",
        leads,
        intent: "show_leads",
      });
    }

    // Autopilot toggle
    if (detection.intent === "autopilot") {
      const config = getAutopilotConfig();
      config.enabled = Boolean(detection.params.enabled);
      saveAutopilotConfig(config);
      return NextResponse.json({
        response: config.enabled ? "Autopilot on. I'll find leads, send follow-ups, and run briefings automatically." : "Autopilot paused.",
        intent: "autopilot",
      });
    }

    // Email outreach
    if (detection.intent === "email_outreach") {
      const leads = getLeads();
      const unsent = leads.filter((l) => l.email && !l.outreachSent);
      if (unsent.length === 0) {
        return NextResponse.json({ response: "No unsent outreach. Find leads first, then I'll draft outreach.", intent: "email" });
      }
      const lead = unsent[0];
      const subject = encodeURIComponent(`AI Receptionist for ${lead.businessName}`);
      const body = encodeURIComponent(lead.outreachDraft || `Hi ${lead.businessName},\n\nI help businesses never miss a call with our AI receptionist service. Would you be open to a quick demo?\n\nBest,\nCallPilotAI Team`);
      return NextResponse.json({
        response: `Opening email to ${lead.businessName} (${lead.email}). Click to send:`,
        mailtoLink: `mailto:${lead.email}?subject=${subject}&body=${body}`,
        lead,
        intent: "email",
      });
    }

    // Mark lead
    if (detection.intent === "mark_lead") {
      const leads = getLeads();
      const recentLead = leads[leads.length - 1];
      if (recentLead) {
        const result = await markLeadInterested(recentLead.id, Boolean(detection.params.interested));
        return NextResponse.json({ response: result.message, intent: "mark_lead" });
      }
      return NextResponse.json({ response: "No leads to update.", intent: "mark_lead" });
    }

    // ─── General chat → STREAMING LLM ───
    const messages: LlmMessage[] = [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: message },
    ];

    // If streaming requested, return SSE stream
    if (wantsStream) {
      const stream = await streamLlm(messages);
      return new Response(stream, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        },
      });
    }

    // Non-streaming fallback
    try {
      const result = await routeLlm(messages);
      return NextResponse.json({ response: result.text, intent: "chat", provider: result.provider });
    } catch {
      return NextResponse.json({
        response: "I need an AI provider to answer that. Add GROQ_API_KEY or GEMINI_API_KEY in Settings.",
        intent: "chat",
        offline: true,
      });
    }
  } catch (error) {
    console.error("Chat error:", error);
    return NextResponse.json({ error: "Internal error", response: "Something went wrong. Try again." }, { status: 500 });
  }
}
