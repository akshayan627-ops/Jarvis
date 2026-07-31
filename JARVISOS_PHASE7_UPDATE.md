# JarvisOS Phase 7 — Integration OS

This build moves Jarvis from AgentOS foundation into an Integration OS foundation.

## Included in this phase

- Voice & wake word architecture: Piper stays as the verbal response engine, with Whisper/wake-word placeholders ready for Tauri desktop.
- Multi-LLM router: planner and chat now use a fallback router instead of only Groq.
  - Primary: Groq
  - Secondary: Gemini
  - Local fallback: Ollama
- Browser automation architecture: Playwright/Browserbase connector status and safe-mode workflow definitions are included.
- Lead Finder: Canada-wide by default, no hardcoded Toronto limit.
- Website Auditor: new website audit agent and `/api/website-audit` endpoint.
- CRM: existing local CRM/CSV saving preserved and Supabase-ready settings added.
- Personalized Email Generator: continues drafting outreach, not sending without approval.
- Gmail, Calendar, Google Sheets: connector hooks and environment settings added.
- Computer Control: safe-mode Tauri/filesystem/MCP placeholders added.
- Content Creator and Social Media Manager: workflow definitions added.
- Shopping Agent: research-only workflow added; purchases require approval.
- Memory & Learning: Mem0 + Notion connector settings added.

## New routes

- `GET /api/phase7/status` — shows Phase 7 capability and connector status.
- `POST /api/website-audit` — audits a website for contact, booking, follow-up, local SEO, and CallPilotAI opportunity.

## New files

- `src/lib/llm/router.ts`
- `src/lib/phase7/capabilities.ts`
- `src/lib/phase7/workflows.ts`
- `src/lib/agents/websiteAuditor.ts`
- `src/app/api/phase7/status/route.ts`
- `src/app/api/website-audit/route.ts`

## Target stack mapped

- Frontend: Next.js + React + Tailwind CSS
- Desktop: Tauri
- Backend: Supabase
- Database: PostgreSQL via Supabase
- Memory: Mem0 + Notion
- Browser Automation: Playwright + Browserbase
- LLMs: Groq + Gemini + Ollama fallback
- Voice: Piper + Whisper
- Search: Tavily
- Authentication: Supabase Auth
- Analytics: PostHog
- Monitoring: Sentry
- Payments: Stripe
- Integrations: MCP servers for GitHub, Google Workspace, Notion, Slack, and filesystem

## Important

This phase does not fake Gmail sending, calendar edits, posting to social media, purchases, payments, or computer control. Those actions remain approval-gated until their real OAuth/MCP/desktop connectors are configured.
