# JarvisOS v2 — Setup Guide & What Works

## 🚀 What Changed (v2)

### 1. Speech Recognition — Now Uses Groq Whisper (FREE)
**Problem:** Browser Web Speech API was inaccurate and only worked in Chrome.
**Fix:** Now uses **Groq Whisper** (`whisper-large-v3`) — the same model used by OpenAI. It understands you perfectly, works in any browser, handles accents, and is 100% free.

### 2. Instant Responses — Streaming
**Problem:** You'd wait 5-30 seconds for a response.
**Fix:** Words now appear **instantly as they come** — streaming from Groq. First token in under 100ms. You see the response forming in real-time.

### 3. Groq as Primary (Fastest LLM API)
**Problem:** Gemini was slow and Ollama timed out.
**Fix:** Groq is now the primary provider. It's the **fastest LLM API on the planet** — sub-100ms first token. Gemini is the fallback for complex reasoning.

### 4. Fast Intent Detection — No LLM Delay
**Problem:** Every message had to go through an LLM, even simple commands.
**Fix:** Common commands ("find leads", "camera on", "briefing") are detected instantly with pattern matching — no LLM call needed. You get a response in milliseconds.

### 5. Autopilot — Jarvis Runs Your Businesses
**Problem:** You had to ask Jarvis to do everything manually.
**Fix:** Turn on Autopilot and Jarvis automatically:
- Finds new leads in your target niche (every 6 hours)
- Drafts outreach emails for every new lead
- Sends follow-ups to cold leads (every 24 hours)
- Gives you a morning/evening briefing
- Never contacts the same person twice

### 6. Multi-Agent System
**Problem:** Jarvis was a single chatbot.
**Fix:** Jarvis is now a multi-agent orchestrator. Different specialized agents handle different tasks:
- **Lead Agent** — Finds, scores, and deduplicates leads
- **Follow-up Agent** — Sends follow-ups to cold leads
- **Content Agent** — Creates video scripts and content projects
- **Research Agent** — Does live web research
- **Audit Agent** — Audits websites for opportunity
- **Briefing Agent** — Generates business briefings
- **Email Agent** — Opens Gmail with pre-filled outreach

---

## 🔑 How to Get Each API Key

### Minimum to start (2 keys, both free):

| Key | What it does | How to get it (FREE) |
|-----|-------------|---------------------|
| **GROQ_API_KEY** | **Primary AI** — fast responses, streaming, AND speech recognition (Whisper) | https://console.groq.com/keys → Create API Key (starts with `gsk_...`) |
| **TAVILY_API_KEY** | Lead discovery, web research | https://tavily.com → Sign up → Dashboard → API Keys (starts with `tvly-...`) |

**That's it.** With just Groq + Tavily, you get:
- ✅ Instant AI responses (streaming)
- ✅ Accurate speech recognition (Whisper)
- ✅ Lead finding and scoring
- ✅ Outreach drafts
- ✅ Follow-ups
- ✅ Autopilot
- ✅ Daily briefings
- ✅ Content creation

### Optional keys:

| Key | What it does | How to get it |
|-----|-------------|---------------|
| **GEMINI_API_KEY** | Better reasoning for complex tasks (secondary provider) | https://aistudio.google.com/apikey — free |
| **DATABASE_URL** | PostgreSQL for persistent storage | https://neon.tech — free tier (0.5GB) |
| **GOOGLE_SHEETS_WEBHOOK_URL** | Auto-sync leads to Google Sheets | See below |
| **BROWSERBASE_API_KEY** | Browser automation for posting content | https://browserbase.com |
| **OLLAMA_URL** | Local/offline AI fallback | https://ollama.ai |

### Google Sheets Webhook Setup

1. Create a Google Sheet with columns: `id, businessName, niche, website, phone, email, city, region, score, status, createdAt`
2. Go to **Extensions → Apps Script**
3. Paste:
```javascript
function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var data = JSON.parse(e.postData.contents);
  sheet.appendRow([data.id, data.businessName, data.niche, data.website, data.phone, data.email, data.city, data.region, data.score, data.status, data.createdAt]);
  return ContentService.createTextOutput(JSON.stringify({status: "ok"}));
}
```
4. Deploy → New deployment → Web app → Anyone → Deploy
5. Copy the URL → paste as `GOOGLE_SHEETS_WEBHOOK_URL`

---

## ✅ What Works Now

### AI Receptionist Business (CallPilotAI)

| Feature | How to use | Speed |
|---------|-----------|-------|
| Find leads | "Find 10 plumbers in Toronto" | ~3 seconds |
| Lead scoring | Automatic (0-100) | Instant |
| Deduplication | Never contacts same person twice | Instant |
| Outreach drafts | Auto-generated per lead | ~2 seconds |
| Follow-ups | "Send follow-ups" | ~5 seconds |
| Interest tracking | "Mark interested" / "Mark not interested" | Instant |
| Google Sheets | Auto-sync via webhook | Instant |
| Website audit | "Audit example.com" | ~5 seconds |
| Email outreach | "Send outreach" → Opens Gmail | Instant |

### Autopilot

| Feature | How to use | Speed |
|---------|-----------|-------|
| Enable | "Turn on autopilot" or click Autopilot panel | Instant |
| Auto-find leads | Configured in Autopilot panel | Every 6 hours |
| Auto-follow-ups | Configured in Autopilot panel | Every 24 hours |
| Auto-briefing | Configured in Autopilot panel | Daily |
| Run now | "Run autopilot" or click Run Now | ~10 seconds |

### Content Creation

| Feature | How to use | Speed |
|---------|-----------|-------|
| Video scripts | "Create a viral video about AI" | ~3 seconds |
| Platform optimization | "Make a TikTok about X" | ~3 seconds |
| Content projects | Track in Content panel | Instant |
| Publishing guide | Auto-generated per project | Instant |

### Voice & Chat

| Feature | How to use | Speed |
|---------|-----------|-------|
| Talk to Jarvis | Click the orb | Instant (Whisper) |
| Type | Ctrl+Space to switch | Instant |
| Streaming responses | Automatic | Words appear instantly |
| Text-to-speech | Automatic | Instant |
| Show/hide chat | "Show chat" / "Hide chat" | Instant |

### Webcam

| Feature | How to use | Speed |
|---------|-----------|-------|
| Turn on | "Jarvis look at my camera" | Instant |
| Turn off | "Jarvis turn off camera" | Instant |
| Live feed | Appears in top-right | Real-time |

---

## 🤖 Multi-Agent Architecture

```
User says something
    ↓
Fast Intent Detection (no LLM, milliseconds)
    ↓
┌─────────────────────────────────────────────────────┐
│  Lead Agent        → Find leads, score, deduplicate │
│  Follow-up Agent   → Send follow-ups to cold leads  │
│  Content Agent     → Create scripts, manage projects │
│  Research Agent    → Tavily web research              │
│  Audit Agent       → Website opportunity scoring     │
│  Briefing Agent    → Business status reports         │
│  Email Agent       → Open Gmail with outreach drafts │
│  Chat Agent        → General AI (Groq streaming)     │
└─────────────────────────────────────────────────────┘
    ↓
Response (streaming, instant)
```

---

## 🚀 Quick Start

```bash
npm install
npm run dev
```

1. Open http://localhost:4173
2. Click Settings (gear icon)
3. Paste your **GROQ_API_KEY** (from https://console.groq.com/keys)
4. Paste your **TAVILY_API_KEY** (from https://tavily.com)
5. Click Save
6. Click the orb and talk to Jarvis

---

## Voice Commands

- "Find 10 plumbers in Toronto"
- "Send follow-ups"
- "Give me my briefing"
- "Look at my camera" / "Turn off camera"
- "Create a viral video about AI"
- "Turn on autopilot"
- "Send outreach"
- "Audit example.com"
- "Show my leads"
- "Research AI receptionist market"
