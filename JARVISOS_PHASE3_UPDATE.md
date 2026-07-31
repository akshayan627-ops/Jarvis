# JarvisOS Phase 3 Update

This build moves Jarvis toward the Agent OS phase while keeping the existing UI structure.

## Updated
- Replaced the image orb with a pure CSS J.A.R.V.I.S. orb.
  - No square image background.
  - Iconic cyan/blue Iron Man-style glow.
  - J.A.R.V.I.S. text inside the core.
  - Reacts while listening/speaking.
- Piper voice output improved.
  - Jarvis tries Piper first for spoken answers.
  - Settings now supports a Piper executable path and Piper .onnx model path.
  - If Piper is not configured, it falls back to browser speech synthesis.
- Settings panel now saves:
  - Groq API key
  - Tavily/TVLY API key
  - Piper EXE path
  - Piper voice model path
- Lead/autopilot engine remains connected to the lead-quality hotfix.
  - Filters out AI tools, tutorials, LinkedIn, YouTube, and lead-gen platforms.
  - Saves real local-service candidates to CRM/local CSV when Tavily is connected.
  - Creates specialized outreach drafts per saved lead.

## Piper setup
Put these in Settings or `.env.local`:

```env
PIPER_EXE=C:\\Users\\aksha\\Desktop\\JarvisOS\\piper\\piper.exe
PIPER_MODEL=C:\\Users\\aksha\\Desktop\\JarvisOS\\piper\\your-voice-model.onnx
```

Or leave settings blank and place `piper.exe` plus a `.onnx` voice model inside one of these folders:
- `/piper`
- `/voices`
- `/models`

## Best next command to test
Ask:

> Jarvis, find me 10 plumbers in Scarborough and create outreach drafts for CallPilotAI.

Jarvis should search with Tavily, filter bad sources, save candidates, make drafts, and speak the result back.
