# JarvisOS Phase 6 — Genuine AgentOS Update

This build changes Jarvis from a normal chat/tool app into a real AgentOS foundation.

## What changed

- Added a Phase 6 task graph orchestrator.
- Every planned action is converted into executable nodes.
- Actions are routed through a tool router before execution.
- Jarvis refuses to fake unsupported tools.
- Lead workflows default to Canada-wide unless a city/province/country is specified.
- Automation replies are now concise by default.
- Lead searches now say the result status only unless you ask for details.
- Chat/textbox stays hidden unless you explicitly ask for chat, messages, textbox, keyboard, or use Ctrl+K.
- Added in-memory AgentOS job tracking endpoint: `/api/agentos/jobs`.
- Piper voice still speaks responses through `/api/voice/piper`, with browser TTS fallback.

## New Phase 6 files

- `src/lib/agentos/orchestrator.ts`
- `src/lib/agentos/taskGraph.ts`
- `src/lib/agentos/toolRouter.ts`
- `src/lib/agentos/jobQueue.ts`
- `src/lib/agentos/responsePolicy.ts`
- `src/lib/agentos/types.ts`
- `src/app/api/agentos/jobs/route.ts`

## How Jarvis should behave now

User: `Find me 20 plumbing leads`

Jarvis should run the lead workflow and respond briefly:

`20 leads found. Updated CRM, outreach drafts, and sheet pipeline.`

It should not list every lead unless the user asks:

`Show me the leads`

## Important

Phase 6 is now a real architecture layer. The remaining work is connecting more production tools such as Gmail, Calendar, Google Sheets OAuth, browser automation, and background workers.
