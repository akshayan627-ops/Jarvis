# JarvisOS Finish Pass

This pass turns the existing base from a planner-only dashboard into a safer execution-oriented AI OS foundation.

## Changed

### 1. Added real Agent OS layer

New files:

- `src/lib/agents/types.ts`
- `src/lib/agents/executor.ts`
- `src/lib/agents/lead.ts`
- `src/app/api/agents/registry/route.ts`
- `src/app/api/agents/execute/route.ts`

The planner now sends safe actions to an agent executor. Agent runs are stored in the database using `agent_runs`.

### 2. Added Lead Generation Agent

The Lead Agent:

- uses Tavily live search
- extracts source-backed candidates
- scores fit for CallPilotAI
- saves only real candidates to the CRM
- tags them as `ai-found` and `needs-verification`
- refuses to fake leads if Tavily is not configured

### 3. Chat now executes plans

`src/app/api/chat/route.ts` now executes planner actions through the agent registry instead of only showing planned actions.

### 4. Added offline planner fallback

If `GROQ_API_KEY` is missing, Jarvis can still route basic lead-generation and research requests through deterministic heuristics instead of fully failing.

### 5. Added setup files

New files:

- `.env.example`
- `README.md`
- `drizzle.config.ts`

Updated:

- package name changed to `jarvisos`
- added `db:push`, `db:studio`, and `check` scripts

## Important limits

This is not a full Tony Stark Jarvis yet. The following are intentionally not faked:

- Gmail sending
- Google Calendar writes
- desktop computer control
- browser automation
- phone companion
- wake word background listener
- real TTS/STT

Those systems need actual connectors before they should claim to work.

## Best next step

Add Gmail/Google OAuth next, then connect the Email Agent to create drafts requiring approval before sending.

## 2026-07-04 Autopilot + Business Fix
- Businesses now work without DATABASE_URL using a built-in local CRM file at `.jarvis-data/local-crm.json`.
- Leads now work without DATABASE_URL and are also appended to `.jarvis-data/leads-sheet.csv`.
- Chat local mode now runs the Lead Agent when Tavily is connected instead of only replying with a setup message.
- Lead Agent now creates source-backed leads, saves them, deduplicates them, scores them, and creates a specialized CallPilotAI outreach draft per lead.
- Business creation now shows real errors instead of silently failing.

Keys needed:
- TAVILY_API_KEY = real lead search / source-backed research
- GROQ_API_KEY = smarter natural replies
- DATABASE_URL = optional PostgreSQL. Not required for basic local CRM now.

## Lead quality hotfix
- Lead agent now defaults CallPilotAI lead requests to real local service businesses instead of AI/software companies.
- Tavily searches are niche + city focused.
- Blocks LinkedIn, YouTube, AI tools, tutorials, lead-gen SaaS, directories, and social pages.
- Saves only local-service website candidates and creates outreach drafts.
