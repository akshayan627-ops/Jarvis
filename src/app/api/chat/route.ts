import { NextRequest, NextResponse } from "next/server";
import { detectIntent, getAutopilotConfig, saveAutopilotConfig } from "@/lib/agents/orchestrator";
import { findLeads, sendFollowUp, markLeadInterested, getLeads } from "@/lib/agents/lead";
import { tavilyResearch } from "@/lib/agents/research";
import { auditWebsite } from "@/lib/agents/websiteAuditor";
import { generateBriefing } from "@/lib/agents/briefing";
import { streamLlm, routeLlm, type LlmMessage } from "@/lib/llm/router";
import { getWeather, getTimeInfo, getEarningsSummary } from "@/lib/agents/quickAnswers";
import { runLeadPipeline, getDeals } from "@/lib/agents/dealPipeline";
import { createContentPipeline, getContentPipelineProjects } from "@/lib/agents/contentPipeline";

const SYSTEM_PROMPT = `You are Jarvis, an AI business assistant running two autonomous businesses:
1. CallPilotAI (AI Receptionist) — Finding qualified local service business deals, drafting outreach, booking demos, managing CRM.
2. Content Creation — Creating viral video scripts, matching Pexels stock footage, compiling CapCut editing instructions.

Rules:
- Be concise. 1-3 sentences max unless asked for details.
- Lead with the action or result, not explanation.
- Use numbers and specific figures.
- Never say "I would" or "I could" — state what you did or what needs configuration.`;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { message, stream: wantsStream } = body;
    if (!message?.trim()) return NextResponse.json({ error: "Message is required" }, { status: 400 });

    // ─── Fast Intent Detection (Instant JSON + Widgets, no LLM required) ───
    const detection = detectIntent(message);

    // Weather
    if (detection.intent === "weather") {
      const location = String(detection.params.location || "Toronto");
      const weather = await getWeather(location);
      return NextResponse.json({
        response: `Weather in ${weather.location}: ${weather.temperature}, ${weather.condition}. Humidity: ${weather.humidity}, Wind: ${weather.wind}.`,
        weather,
        intent: "weather",
      });
    }

    // Time
    if (detection.intent === "time") {
      const timezone = String(detection.params.timezone || "");
      const timeData = getTimeInfo(timezone);
      return NextResponse.json({
        response: `Current time in ${timeData.location}: ${timeData.time} (${timeData.date}).`,
        time: timeData,
        intent: "time",
      });
    }

    // Earnings / Revenue
    if (detection.intent === "earnings") {
      const earnings = getEarningsSummary();
      return NextResponse.json({
        response: `Total Revenue: $${earnings.totalRevenue.toLocaleString()} | MRR: $${earnings.monthlyRecurringRevenue.toLocaleString()} (${earnings.closedWonDeals} closed deals, CallPilotAI: $${earnings.callPilotRevenue.toLocaleString()}, Content: $${earnings.contentRevenue.toLocaleString()}).`,
        earnings,
        intent: "earnings",
      });
    }

    // Webcam
    if (detection.intent === "webcam_on" || detection.intent === "webcam_off") {
      const turnOn = detection.intent === "webcam_on";
      return NextResponse.json({
        response: turnOn ? "Camera on." : "Camera off.",
        action: turnOn ? "webcam_on" : "webcam_off",
        intent: "webcam",
      });
    }

    // Deal Pipeline
    if (detection.intent === "run_deal_pipeline") {
      const niche = String(detection.params.niche || "dental");
      const location = String(detection.params.location || "Canada");
      const result = await runLeadPipeline(niche, location, 5);
      return NextResponse.json({
        response: result.message,
        deals: result.deals,
        intent: "deals",
      });
    }

    if (detection.intent === "show_deals") {
      const deals = getDeals();
      return NextResponse.json({
        response: deals.length > 0
          ? `Deal Pipeline: ${deals.length} total deals (${deals.filter((d) => d.stage === "closed_won").length} closed won, ${deals.filter((d) => d.stage === "interested").length} interested).`
          : "No deals in pipeline yet. Say 'run deal pipeline for dentists in Canada' to discover qualified local deals.",
        deals,
        intent: "deals",
      });
    }

    // Lead Generation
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

    // Content Creation
    if (detection.intent === "create_content" && detection.confidence > 0.8) {
      const project = await createContentPipeline(
        String(detection.params.topic || "AI Business Automation"),
        String(detection.params.platform || "youtube")
      );
      return NextResponse.json({
        response: `Created "${project.title}" for ${project.platform.toUpperCase()}. Script and stock footage matched. CapCut instructions generated.`,
        contentProject: project,
        intent: "content",
      });
    }

    // Show leads
    if (detection.intent === "show_leads") {
      const leads = getLeads();
      return NextResponse.json({
        response: leads.length > 0
          ? `${leads.length} leads in CRM. ${leads.filter((l) => l.interested).length} interested, ${leads.filter((l) => l.outreachSent && !l.interested && l.followUpCount < 3).length} need follow-up.`
          : "No leads yet. Say 'find leads for plumbers in Vancouver' to start.",
        leads,
        intent: "show_leads",
      });
    }

    // Show content
    if (detection.intent === "show_content") {
      const projects = getContentPipelineProjects();
      return NextResponse.json({
        response: projects.length > 0
          ? `${projects.length} content projects in pipeline.`
          : "No content projects yet. Say 'create a video about AI automation' to generate one.",
        contentProjects: projects,
        intent: "show_content",
      });
    }

    // Autopilot
    if (detection.intent === "autopilot") {
      const config = getAutopilotConfig();
      config.enabled = Boolean(detection.params.enabled);
      saveAutopilotConfig(config);
      return NextResponse.json({
        response: config.enabled
          ? "Autopilot enabled. Running automated lead discovery, follow-ups, and briefings in background."
          : "Autopilot paused.",
        intent: "autopilot",
      });
    }

    // Email outreach
    if (detection.intent === "email_outreach") {
      const leads = getLeads();
      const unsent = leads.filter((l) => l.email && !l.outreachSent);
      if (unsent.length === 0) {
        return NextResponse.json({ response: "No unsent outreach emails. Find leads first.", intent: "email" });
      }
      const lead = unsent[0];
      const subject = encodeURIComponent(`AI Receptionist for ${lead.businessName}`);
      const body = encodeURIComponent(lead.outreachDraft || `Hi ${lead.businessName},\n\nNever miss a customer call again with CallPilotAI.\n\nBest,\nCallPilotAI Team`);
      return NextResponse.json({
        response: `Drafted outreach for ${lead.businessName} (${lead.email}). Click mailto link to review and send.`,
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
      return NextResponse.json({ response: "No leads available to update.", intent: "mark_lead" });
    }

    // ─── General Chat → STREAMING SSE ───
    const messages: LlmMessage[] = [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: message },
    ];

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
        response: "I need an AI provider key to answer that. Add GROQ_API_KEY or GEMINI_API_KEY in Settings.",
        intent: "chat",
        offline: true,
      });
    }
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json({ error: "Internal error", response: "Something went wrong. Please try again." }, { status: 500 });
  }
}
