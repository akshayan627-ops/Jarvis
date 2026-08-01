# JarvisOS — Your AI Business Assistant

JarvisOS is a fully functional AI-powered business assistant built with Next.js 16, React 19, and Tailwind CSS. It runs locally and automates your two businesses: **AI Receptionist** and **Content Creation**.

## Quick Start

### 1. Install & Run

```bash
npm install
npm run dev
```

Open **http://localhost:4173**

### 2. Add Your API Keys

**Option A:** Open Jarvis → Settings (gear icon) → paste your keys → click Save

**Option B:** Edit `.env.local` directly and restart

When you save keys in Settings, they automatically update `.env.local` and are applied to Jarvis immediately — no restart needed.

### 3. Minimum Keys to Get Started

| Key | What it does | Get it free |
|-----|-------------|-------------|
| `GEMINI_API_KEY` | AI responses, planning, content creation | [Google AI Studio](https://aistudio.google.com/apikey) |
| `TAVILY_API_KEY` | Lead discovery, web research | [Tavily](https://tavily.com) — 1000 free searches/month |

That's it. Add those two keys and Jarvis is fully operational.

---

## What Works

### 🎯 AI Receptionist Business (CallPilotAI)

- **Find leads** — "Jarvis, find 10 plumbers in Toronto" — searches Tavily, scores leads, saves to CRM
- **Deduplication** — Never contacts the same person twice (checked by email + phone)
- **Outreach drafts** — Auto-generates personalized outreach emails for each lead
- **Follow-ups** — "Jarvis, send follow-ups" — drafts follow-ups for leads that haven't responded (max 3 per lead)
- **Interest tracking** — Mark leads as interested/not interested, tracked in CRM
- **Google Sheets sync** — Auto-syncs all leads to Google Sheets via webhook
- **CSV backup** — All leads also saved to `.jarvis-data/leads-sheet.csv`
- **Website audit** — "Audit example.com" — checks contact info, booking, after-hours support, chat widgets, and CallPilotAI opportunity score

### 🎬 Content Creation Business

- **Video scripts** — "Create a viral video about AI" — generates optimized scripts for YouTube, TikTok, Instagram, etc.
- **Content projects** — Tracks all content projects with status (draft → generating → editing → ready → published)
- **Publishing instructions** — Step-by-step guide for each project: generate video, add music, compile, post to all platforms
- **Browser automation** — Ready for Browserbase integration to auto-post content

### 📊 Daily Briefing

- **Morning/Evening debrief** — Automatically triggers when you first open Jarvis each day
- Shows: total leads, new leads today, interested leads, follow-ups needed, active content projects, recent activity
- Say "Give me my briefing" anytime

### 📷 Webcam

- **"Jarvis, look at my camera"** — Turns on webcam
- **"Jarvis, turn off camera"** — Turns off webcam
- Live feed with scan-line effect and JARVIS VISION overlay
- Camera permission is only requested when you turn it on

### 🧠 Memory

- Keyword-searchable memory storage
- Categories: general, preference, business, lead, contact, instruction
- Pin important memories

### 🗣️ Voice

- Click the orb to talk (Chrome/Edge)
- Press **Ctrl+Space** to switch between voice and text mode
- Browser TTS speaks responses, Piper TTS supported if configured
- Say "show chat" / "hide chat" to toggle conversation panel

### 🤖 Multi-LLM Router

- **Gemini** (primary) — planning, reasoning, tool orchestration
- **Groq** (secondary) — fast responses
- **Ollama** (fallback) — offline/local mode
- Automatic fallback chain: Gemini → Groq → Ollama

---

## API Keys Reference

| Key | Required? | What it does | How to get it |
|-----|-----------|-------------|---------------|
| `GEMINI_API_KEY` | **Yes** (recommended) | Primary AI provider for all responses | [Google AI Studio](https://aistudio.google.com/apikey) — free tier available |
| `GROQ_API_KEY` | Optional | Fast AI responses, secondary provider | [Groq Console](https://console.groq.com/keys) — free tier available |
| `TAVILY_API_KEY` | **Yes** (for leads) | Live web research and lead discovery | [Tavily](https://tavily.com) — 1000 free searches/month |
| `DATABASE_URL` | Optional | PostgreSQL for persistent storage | [Neon](https://neon.tech) or [Supabase](https://supabase.com) — free tier |
| `GOOGLE_SHEETS_WEBHOOK_URL` | Optional | Auto-sync leads to Google Sheets | Create Apps Script webhook (see below) |
| `BROWSERBASE_API_KEY` | Optional | Browser automation for content posting | [Browserbase](https://browserbase.com) |
| `OLLAMA_URL` | Optional | Local AI fallback | [Ollama](https://ollama.ai) — install + `ollama pull qwen2.5-coder:7b` |
| `PIPER_EXE` / `PIPER_MODEL` | Optional | Natural voice output | [Piper](https://github.com/rhasspy/piper) + voice model |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional | Gmail/Calendar OAuth | [Google Cloud Console](https://console.cloud.google.com) |

### Google Sheets Webhook Setup

1. Create a Google Sheet with columns: id, businessName, niche, website, phone, email, city, region, score, status, createdAt
2. Go to Extensions → Apps Script
3. Paste this code:

```javascript
function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var data = JSON.parse(e.postData.contents);
  sheet.appendRow([data.id, data.businessName, data.niche, data.website, data.phone, data.email, data.city, data.region, data.score, data.status, data.createdAt]);
  return ContentService.createTextOutput(JSON.stringify({status: "ok"}));
}
```

4. Deploy → New deployment → Web app → Anyone can access
5. Copy the URL and paste it as `GOOGLE_SHEETS_WEBHOOK_URL`

---

## Architecture

- **Frontend:** Next.js 16 + React 19 + Tailwind CSS + Zustand + Framer Motion
- **Backend:** Next.js API routes
- **Database:** PostgreSQL (Drizzle ORM) when available, local JSON/CSV fallback
- **AI:** Gemini (primary) → Groq → Ollama fallback chain
- **Voice:** Web Speech API (input) + Piper/browser TTS (output)
- **Webcam:** Browser MediaDevices API with permission toggle

## Voice Commands

- "Jarvis, find 10 plumbers in Toronto"
- "Jarvis, send follow-ups"
- "Jarvis, give me my briefing"
- "Jarvis, look at my camera"
- "Jarvis, turn off camera"
- "Jarvis, create a viral video about AI"
- "Show chat" / "Hide chat"
- "Audit example.com"
- "Show my leads"
- "Research AI receptionist market"

## Keyboard Shortcuts

- **Ctrl+Space** — Toggle voice/text input mode
- **Click orb** — Start/stop voice input

## Local Mode

Jarvis works without any API keys in local mode:
- Chat returns honest "needs API key" messages
- Lead search, research, and content creation require Tavily + Gemini/Groq
- Webcam, memory, and UI panels work without keys
- All data is stored in `.jarvis-data/` as JSON/CSV files

---

## Windows Quick Start

Double-click `start-jarvis.bat` or run:

```powershell
.\start-jarvis.ps1
```

This will install dependencies, create `.env.local` from `.env.example`, and start Jarvis on port 4173.
