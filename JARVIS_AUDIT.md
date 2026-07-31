# JarvisOS Repository Audit

Audit date: 2026-07-30  
Scope: existing repository only; no product code, configuration, or UI was changed during this audit.

## 1. Architecture Overview

### Frontend

- Next.js 16 App Router and React 19 application rooted at `src/app/page.tsx`.
- The approved Jarvis UI is composed from `HomeScreen`, the orb, voice/text input, conversation panel, sidebar, top bar, right-side panels, and draggable response widgets.
- Client state is managed with Zustand in `src/store/jarvis.ts`.
- Styling uses global Tailwind/CSS and Framer Motion. The existing visual identity, orb asset, layout, colors, and animations are intact.

### Backend

- Next.js route handlers under `src/app/api` are the complete server layer.
- `/api/chat` coordinates chat persistence, planner execution, memory recall, AgentOS task graphs, and response selection.
- Specialist agents implement lead research, Tavily research, and a basic website audit. Other agent identities are explicitly non-executable stubs.

### Desktop Application Layer

- There is no desktop application layer in this repository: no Tauri/Electron package, desktop build configuration, native wake-word service, or background OS service exists.
- The current “desktop” experience is a browser app. Voice input uses the browser Web Speech API and output uses Piper through a server route with browser speech-synthesis fallback.

### Databases and Local Storage

- PostgreSQL is implemented with Drizzle (`src/db/schema.ts`, `src/db/index.ts`) when `DATABASE_URL` is present.
- Without PostgreSQL, businesses and leads use JSON/CSV files in `.jarvis-data`; chats, tasks, approvals, notifications, and memories do not have a complete local fallback.
- Database tables cover conversations/messages, memories, businesses, leads, tasks, agent runs, approvals, connectors, notifications, research, revenue, campaigns, and study items.

### APIs

- Chat, health, settings, voice/Piper, AgentOS jobs, lead/business/task/memory/approval/notification CRUD, research, briefing, capability status, and website-audit routes exist.
- The route layer accepts unvalidated JSON bodies and has no authentication or user/workspace isolation.

### Authentication

- No authentication or authorization is implemented. Supabase variables are configuration placeholders only; no Supabase client, auth session, OAuth flow, or tenant boundary exists.

### AI Providers

- `src/lib/llm/router.ts` supports Groq, Gemini REST, and Ollama in configured fallback order.
- Calls are non-streaming. Provider selection is environment-based; the UI does not expose a safe, explicit provider switch.
- Current defaults are `llama3.1:8b` for Ollama and `gemini-1.5-flash`, not the requested `qwen2.5-coder:7b` and `gemini-2.5-flash`.

### Memory System

- Conversation messages are persisted only with PostgreSQL.
- Long-term memories are keyword-searchable PostgreSQL rows; pinned memories and simple automatic extraction exist.
- There are no embeddings, semantic/vector search, entities, project/task memory models, summarization, retention/cleanup, memory consent, or per-user scoping.

### Automation System

- The planner creates actions, AgentOS turns them into an in-memory task graph, and the executor dispatches supported actions.
- Jobs are process-local (`Map`), synchronous, not durable, not scheduled, and are lost on restart or across instances.
- Lead search, research, local CRM/CSV write, and Google Sheets webhook write are operational paths. Gmail, calendar, browser automation, content, shopping, computer control, and social automation are defined as non-executable placeholders.

### Tools and Integrations

- Real integrations: Groq, Gemini, Ollama, Tavily, Piper (if installed), PostgreSQL, local files/CSV, optional Google Sheets webhook.
- Declared but not implemented: Gmail/Calendar OAuth, Supabase Auth, Browserbase/Playwright, Mem0, Notion, PostHog, Sentry, Stripe, MCP connectors, Tauri, Whisper, and wake word.

## 2. Current Features

### Working or substantially implemented

- Approved browser UI: Jarvis orb, motion, sidebar, panels, chat history display, widgets, and keyboard/text input.
- Browser speech recognition on Chrome/Edge, microphone level animation, orb interaction, Piper response attempt, and browser TTS fallback.
- Conversation persistence and history when PostgreSQL is configured.
- Local business and lead CRM/CSV fallback when PostgreSQL is absent.
- Groq/Gemini/Ollama sequential fallback router for ordinary non-streaming responses.
- Tavily-backed research and a source-filtered lead workflow that fetches business/contact pages, extracts public contacts, scores leads, writes CRM/CSV records, and drafts outreach.
- Basic daily briefing from real PostgreSQL task/lead/business/approval data.
- Memory CRUD and basic keyword recall when PostgreSQL is configured.
- Website audit that evaluates fetched HTML for simple contact, booking, after-hours, chat, email, and structured-data signals.
- Explicit refusal for unsupported agent tools rather than pretending they were executed.

### Present but not reliably working end-to-end

- The panels compile into the UI, but the project currently fails linting because several data-loading callbacks are referenced before declaration.
- Database-only panels (tasks, approvals, notifications, memories, briefings) return errors in local mode instead of a clear, supported empty/local state.
- Top-bar connection state is hardcoded to `Online`; it is not tied to provider/server health.

## 3. Broken Features and Defects

### Build and type quality

1. `npm.cmd run typecheck` fails in `src/app/api/leads/route.ts:48`: a nullable database `metadata` value is passed to a local type that excludes `null`.
2. ESLint reports 8 errors and 3 warnings. The primary errors occur in the approvals, businesses, leads, memory, and tasks panels because effects call functions declared later as mutable closures; Settings also has effect/state and unescaped-quote errors.
3. `npm.cmd run build` fails in this environment before source compilation. Next/Turbopack chooses `C:\Users\aksha` due to another lockfile, then cannot read that directory. Configure `turbopack.root` to this repository so builds are deterministic.

### Functional defects

1. The text shortcut is Ctrl/Cmd+K, not the required Ctrl+Space. Escape only works via the close button; it has no keyboard handler. Text mode still renders microphone controls and always speaks responses, so it is not silent/no-microphone/no-TTS mode.
2. The chat endpoint reports Ollama as “connected” merely because a default URL/model exists; it does not verify Ollama or the requested model is available. Its fallback availability check similarly treats an unverified default as an available provider.
3. No streaming implementation exists in UI or backend despite the target requirement.
4. Planner output is parsed and trusted without schema validation. A malformed/provider-invented action can reach the agent routing layer.
5. The AgentOS graph is linear but does not actually enforce dependency completion before subsequent nodes. Job history is global in memory, unauthenticated, and disappears on restart.
6. Approving an approval record only changes a status; it does not resume or execute an associated pending operation.
7. Dashboard has a hard-coded “6 agents” metric even though only three agents can execute anything and several areas are stubs.
8. Right-side Study, Content, and Shopping panels explicitly show “Coming soon”; their corresponding agents are non-executable.
9. Several Phase 7 capability labels call planned/scaffolded systems “live” or “supported” in ways that overstate their implementation (notably CRM/Supabase-ready, personalized-email/LMM router, and browser/Tauri hooks).
10. There is no database migration directory or migration workflow; `db:push` is the only schema deployment path.

### Security defects (highest priority)

1. No authentication protects any API route. Any reachable client can read/alter CRM, tasks, memories, approvals, settings, notifications, and AgentOS job data.
2. `SettingsPanel` stores provider and service-role secrets in `localStorage`, then sends some keys in chat request bodies. Browser storage is vulnerable to XSS and key material should not be handled this way.
3. `/api/settings` accepts arbitrary secret values without authentication and writes them both to `data/settings.json` and `.env.local`; values are also applied process-wide. This is unsafe in a multi-user/server deployment and introduces cross-request credential contamination.
4. `/api/voice/piper` accepts executable and model filesystem paths from the request, then invokes the selected executable. Without authentication and allowlists, this is remote command execution risk. Recursive model discovery has no bounded depth or permission model.
5. The website auditor fetches arbitrary user-supplied URLs with no URL/IP allowlist, DNS/private-network checks, redirect controls, size/timeout limits, or content-type validation. This is SSRF risk.
6. Route inputs use casts instead of runtime validation. Status/type/URL/ID/length constraints are not enforced, enabling malformed data and resource abuse.
7. No rate limiting, CSRF protection, audit identity, security headers/CSP configuration, secrets-at-rest protection, or external-call timeout policy exists.
8. `.env.local` is present and no `.gitignore` exists in the repository root. If version control is initialized or this folder is copied, local credentials may be accidentally included.

## 4. Fake / Placeholder Features

The following are confirmed placeholders or partial scaffolds and should not be presented as operational features:

- Tauri desktop app, background wake word, Whisper speech service, native computer control.
- Gmail, Google Calendar, official Google Sheets OAuth, Browserbase/Playwright automation, Mem0, Notion, Supabase Auth, MCP integrations, PostHog, Sentry, Stripe, social posting, purchasing, content studio, study workspace, shopping agent.
- Stub agents registered in `src/lib/agents/executor.ts`: executive, email, gmail, calendar, shopping, content, social, study, coding, browser, computer, CRM, sheets, and memory.
- `phase7Capabilities` and the target-stack map are documentation/configuration claims, not connector implementations.
- The dashboard agent count is hard-coded.
- The current local-mode responses are intentionally honest setup/status messages rather than fake AI results; retain that behavior, but make provider availability accurate.

## 5. Code Quality Review

- The chat route combines local fallback, persistence, planning, execution, briefing, response selection, and metadata construction; split it into testable services after critical fixes.
- Key settings logic is duplicated between browser storage, request payloads, server JSON, `.env.local`, and `process.env`. Replace with one server-only secret configuration boundary.
- Type safety is weakened by broad casts (`as never`, inferred database inserts, action casts) and unvalidated dynamic JSON.
- Database routes repeat query/filter/update patterns and omit shared validation/error handling.
- The business list performs N+1 database queries for lead/revenue totals; replace with aggregation queries.
- Browser fetches do not consistently check `response.ok`; several UI operations can show stale optimistic state after a failed update.
- UI copy/source files contain mojibake (for example `â€”`, `â€¢`, `â€œ`), which should be repaired as a focused non-visual correctness pass.
- No automated tests exist for routes, provider routing, planner validation, memory recall, permissions, or critical UI behavior.
- Outbound Tavily, Ollama, Gemini, website, and webhook calls lack a consistent timeout/retry/error taxonomy.

## 6. Exact Files Recommended for Modification

| File | Purpose | Why it needs change |
| --- | --- | --- |
| `next.config.ts` | Next/Turbopack config | Pin this repository as Turbopack root to make production builds work. |
| `src/app/api/leads/route.ts` | Lead CRUD | Fix the failing local metadata type and add validation. |
| `src/components/panels/ApprovalsPanel.tsx` | Approval UI | Resolve lint error and show true approval state. |
| `src/components/panels/BusinessesPanel.tsx` | Business UI | Resolve lint error and handle failed loading consistently. |
| `src/components/panels/LeadsPanel.tsx` | Lead UI | Resolve lint error, stale error handling, and safe status updates. |
| `src/components/panels/MemoryPanel.tsx` | Memory UI | Resolve lint error; align UI with supported memory types. |
| `src/components/panels/TasksPanel.tsx` | Task UI | Resolve lint error and validation/error handling. |
| `src/components/panels/SettingsPanel.tsx` | Settings UI | Remove browser secret vault and unsupported connector claims; use server-safe status only. |
| `src/components/chat/InputBar.tsx` | Text/voice input | Implement Ctrl+Space, Escape, explicit silent text mode, and preserve voice behavior. |
| `src/components/home/HomeScreen.tsx` | Main interaction coordinator | Stop sending keys from browser; honor text-mode silence; surface accurate errors. |
| `src/lib/llm/router.ts` | Provider routing | Use requested defaults, health/model checks, explicit selection, timeouts, streaming API, and safe fallback. |
| `src/lib/planner.ts` | Intent/planning | Validate and normalize provider JSON before it can trigger tools. |
| `src/app/api/chat/route.ts` | Chat orchestration | Add request validation, streaming, history limits/summaries, provider metadata, and a smaller service boundary. |
| `src/lib/memory.ts` and `src/db/schema.ts` | Memory model | Add scoped memory classes, summaries, embeddings/vector retrieval, entity/project/task links, lifecycle fields. |
| `src/app/api/memory/route.ts` | Memory API | Add validation, ownership/scoping, local-mode policy, and cleanup actions. |
| `src/lib/agentos/*` | Task graph/job runtime | Make jobs durable, dependency-aware, permission-gated, resumable, and observable. |
| `src/app/api/approvals/route.ts` | Approval endpoint | Authenticate, validate, and connect approval resolution to a queued action. |
| `src/app/api/agents/execute/route.ts` and `src/lib/agents/executor.ts` | Agent execution | Enforce server-side tool permissions, schemas, audit logging, and action allowlists. |
| `src/lib/agents/websiteAuditor.ts` and `src/app/api/website-audit/route.ts` | Website audit | Add SSRF defenses and strict outbound fetch limits. |
| `src/app/api/voice/piper/route.ts` | Piper bridge | Remove request-supplied executable paths; allow only configured server-side binary/model. |
| `src/lib/server/settings.ts` and `src/app/api/settings/route.ts` | Secret settings | Replace plaintext/browser-controlled secret persistence with server-only env/secure store and access control. |
| `src/db/index.ts` and all protected route handlers | Database/API access | Add authenticated request context and per-user/workspace isolation. |
| `.env.example`, `README.md`, `start-jarvis.ps1`, `start-jarvis.bat` | Setup | Update provider defaults and truthful setup/feature status. |
| `.gitignore` (new) | Secret/data protection | Exclude `.env.local`, `data/`, `.jarvis-data/`, audio/temp artifacts, and local builds. |
| `src/lib/phase7/capabilities.ts`, `src/lib/phase7/workflows.ts`, `src/components/layout/RightPanel.tsx`, `src/components/panels/DashboardPanel.tsx` | Capability/UI truthfulness | Label scaffolds accurately and remove hard-coded agent count without changing visual design. |

## 7. Improvement Roadmap

### Phase 1: Critical fixes

1. Fix the TypeScript and lint errors; pin Turbopack root; verify `check` and production build.
2. Add `.gitignore`; remove plaintext browser secret handling and request-provided executable paths.
3. Introduce authentication/authorization and runtime request validation before enabling exposed write routes.
4. Add SSRF-safe outbound URL policy, fetch timeouts, request size limits, and tool allowlists.
5. Make offline/database-only views fail safely and truthfully; correct status/capability claims.

### Phase 2: AI provider improvements

1. Set `OLLAMA_URL`/`OLLAMA_MODEL=qwen2.5-coder:7b` and `GEMINI_MODEL=gemini-2.5-flash` as the documented/default configuration, while retaining compatibility with existing `OLLAMA_BASE_URL`.
2. Add server-side provider selection, startup/health/model discovery, bounded fallback, standardized errors, and telemetry without secret exposure.
3. Implement token streaming end-to-end with cancellation and conversation history summarization.
4. Validate structured planner output with a schema and restrict it to registered safe actions.

### Phase 3: Memory improvements

1. Define user preferences, project, task, entity, conversation, and long-term memory records with owner/workspace scope.
2. Add embeddings/vector search, hybrid retrieval, source/confidence metadata, automatic context budgets, and recall logging.
3. Add turn/conversation summaries, explicit memory consent and editing, deduplication, retention, cleanup, and deletion paths.

### Phase 4: Automation improvements

1. Persist jobs and approval-linked operations in PostgreSQL; add a worker/queue, retries, idempotency, cancellation, and observable execution logs.
2. Build real OAuth/connector adapters for Gmail, Calendar, Drive, Sheets, browser automation, and files, one at a time.
3. Use capability-specific permissions and explicit approvals for every side effect; approvals should resume the exact prepared operation, not merely change a row.
4. Keep lead research as the first real workflow and test it against no-key, failed-provider, duplicate, and webhook-failure cases.

### Phase 5: Polish and reliability

1. Add the Ctrl+Space command palette while preserving the approved visual design; make text mode fully silent and keep voice mode independent.
2. Repair encoding, accessible labels/focus/keyboard interactions, meaningful connection health, and responsive error states.
3. Add route/unit/integration tests, a CI `check`/build gate, structured logs, monitoring, and documentation that distinguishes live from planned features.

## Verification Performed

- Repository tree and all application source areas were inspected.
- Environment variable names/configuration presence were checked without exposing values; no provider API keys, database URL, or third-party service keys are configured in the current `.env.local`.
- `npm.cmd run typecheck`: failed at the local leads metadata mismatch.
- `npx.cmd eslint .`: failed with 8 errors and 3 warnings listed above.
- `npm.cmd run build`: failed because Turbopack inferred the parent user directory as workspace root and could not read it.

## Stop Point

No implementation changes have been made. The next action should be Phase 1 only, beginning with the build/type/lint blockers and the secret/execution/SSRF security boundaries, while retaining the approved UI exactly as-is.

## Approved Provider Routing Policy (implemented after this audit)

1. Gemini 2.5 Pro/Flash: primary assistant for planning, reasoning, long context, memory, and tool orchestration.
2. Groq: preferred only for coding and fast/lightweight requests; it remains the secondary general fallback.
3. Tavily: dedicated research provider for live web research, lead discovery, and fact lookup; it is never used as a conversational LLM.
4. Ollama (`qwen2.5-coder:7b`): verified local/private/offline fallback when cloud providers are unavailable.
