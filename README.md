# JarvisOS Phase 5 — Voice-First Autopilot

This build keeps the current UI, stops auto-opening the chat panel, makes responses shorter by default, uses Canada-wide lead search unless a location is specified, and keeps Piper verbal replies active.

Say **show chat** to reveal the conversation, or **hide chat** to return to orb-only mode.

---

# JarvisOS

A runnable Next.js base for JarvisOS.

## Fastest way to open on Windows

1. Extract the ZIP.
2. Double-click `start-jarvis.bat`.
3. Keep the black terminal window open.
4. JarvisOS will open at `http://localhost:3000`.

The first launch installs dependencies, so it can take a few minutes.

## Manual launch

```bash
npm install
npm run dev
```

Then open:

```text
http://localhost:3000
```

## Local mode

JarvisOS now opens even if you do not have API keys or a database yet.

Without keys, the UI works and chat returns honest local-mode responses.
It will not fake leads, memory, tasks, CRM data, or research.

## Unlock real features

Copy `.env.example` to `.env.local`, then add:

```env
GROQ_API_KEY=your_groq_key
TAVILY_API_KEY=your_tavily_key
DATABASE_URL=your_postgres_url
```

What each one unlocks:

- `GROQ_API_KEY` = real AI responses/planning
- `TAVILY_API_KEY` = live research and lead discovery
- `DATABASE_URL` = memory, tasks, CRM, leads, businesses, and agent run logs

## Verified

This pass was checked with:

```bash
npm run typecheck
npm run build
```

Both passed.

## Latest update in this build

- Replaced the generated CSS orb with your uploaded J.A.R.V.I.S. orb image in `public/jarvis-orb.jpg`.
- Removed the date/time block from the top bar while keeping the rest of the UI layout.
- Added browser voice input using Web Speech Recognition, plus text-to-speech replies.
- Added microphone level animation so the orb pulses/moves while you talk.
- Added Settings → API Key Vault for Groq and Tavily/TVLY keys. Keys are saved in this browser and sent with chat/research requests.
- Added movable answer widgets with a small X close button for longer answers, research, lead, task, and briefing responses.

Voice notes: use Chrome or Edge, allow microphone permission, then click the mic button. Browser TTS voices depend on your Windows/browser voices.

## Voice update
- Click the orb to talk. The text box will not open unless you press the keyboard button or Ctrl/Cmd+K.
- Voice input uses your browser microphone speech recognition, so use Chrome or Edge and allow microphone permission.
- Jarvis tries Piper first for voice output. Install Piper locally, download a `.onnx` voice model, then set `PIPER_EXE` and `PIPER_MODEL` in `.env.local`. If Piper is not configured, it falls back to browser speech.

### Lead quality note
For best results, ask Jarvis with a niche and city, for example: `find plumbers in Scarborough` or `find dental clinics in Toronto`. The lead agent now filters out AI software/tutorial results and only keeps local service business candidates.

## Phase 4 Lead Autopilot

This build improves automation beyond generic web search. When you ask Jarvis to find leads, it now:

1. Plans niche, city, and target count.
2. Searches for official local business websites only.
3. Filters out LinkedIn, YouTube, directories, tutorials, AI tools, and lead-gen platforms.
4. Opens business websites/contact pages.
5. Extracts emails and phone numbers when visible.
6. Scores each lead for CallPilotAI fit.
7. Saves to CRM and `.jarvis-data/leads-sheet.csv`.
8. Creates a specialized outreach draft for every saved lead.
9. If `GOOGLE_SHEETS_WEBHOOK_URL` is set in `.env.local`, it posts the lead row to that webhook too.

Example prompts:

- `Jarvis, find 10 plumbers in Scarborough`
- `Find 15 dental clinics in Markham and draft outreach`
- `Get me HVAC leads in Toronto and save them`

For Google Sheets, create a simple Apps Script webhook and put its deployed web app URL in `.env.local`:

```env
GOOGLE_SHEETS_WEBHOOK_URL=https://script.google.com/macros/s/YOUR_DEPLOYMENT/exec
```

Jarvis will never claim emails were sent. It only drafts outreach until you add a sending connector and approve the action.

## Phase 6 AgentOS

This package includes the genuine Phase 6 AgentOS foundation:

- Planner → task graph → tool router → specialist agent execution.
- Canada-wide lead search by default unless a location is named.
- Concise automation responses by default.
- Chat/text input stays hidden unless requested or Ctrl+K is pressed.
- Piper voice endpoint for spoken responses, with browser TTS fallback.
- In-memory job status endpoint: `/api/agentos/jobs`.

For lead generation, add `TAVILY_API_KEY`. For smart responses, add `GROQ_API_KEY`. For Piper, add `PIPER_EXE` and `PIPER_MODEL` or place Piper and a `.onnx` voice inside `/piper`, `/voices`, or `/models`.

## Phase 7 — Integration OS

Jarvis now has a real multi-provider LLM router and a Phase 7 capability registry.

### Check status

Open:

```bash
http://localhost:3000/api/phase7/status
```

### New connector settings

You can add these in `.env.local` or Settings:

```bash
GROQ_API_KEY=
GEMINI_API_KEY=
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.1:8b
TAVILY_API_KEY=
PIPER_EXE_PATH=
PIPER_MODEL_PATH=
NEXT_PUBLIC_SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
BROWSERBASE_API_KEY=
MEM0_API_KEY=
NOTION_API_KEY=
NEXT_PUBLIC_POSTHOG_KEY=
SENTRY_DSN=
STRIPE_SECRET_KEY=
```

### Website audit

```bash
curl -X POST http://localhost:3000/api/website-audit \
  -H "Content-Type: application/json" \
  -d '{"url":"example.com"}'
```

### Safety

Jarvis can draft and prepare work automatically, but sending emails, publishing content, making purchases, changing your computer, and payments still require approval.
