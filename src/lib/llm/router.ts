import { Groq } from "groq-sdk";
import { getEnvVar } from "@/lib/server/settings";

// ─── Types ───
export interface LlmMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface LlmResult {
  text: string;
  provider: string;
  model: string;
  fallbackUsed: boolean;
  usage?: { promptTokens: number; completionTokens: number };
}

// ─── Audit ───
function audit(event: string, data: Record<string, unknown>) {
  console.log(JSON.stringify({ service: "jarvisos", event, ...data, at: new Date().toISOString() }));
}

// ─── Provider: Groq (FASTEST — primary for speed) ───
async function callGroq(messages: LlmMessage[], model?: string): Promise<LlmResult> {
  const key = getEnvVar("GROQ_API_KEY");
  if (!key) throw new Error("GROQ_API_KEY not set");
  const client = new Groq({ apiKey: key });
  const m = model || getEnvVar("GROQ_MODEL") || "llama-3.1-8b-instant";
  const resp = await client.chat.completions.create({
    model: m,
    messages,
    temperature: 0.7,
    max_tokens: 4096,
  });
  return {
    text: resp.choices[0]?.message?.content || "",
    provider: "groq",
    model: m,
    fallbackUsed: false,
    usage: resp.usage
      ? { promptTokens: resp.usage.prompt_tokens, completionTokens: resp.usage.completion_tokens }
      : undefined,
  };
}

// ─── Groq Streaming ───
export async function streamGroq(messages: LlmMessage[], model?: string): Promise<ReadableStream<Uint8Array>> {
  const key = getEnvVar("GROQ_API_KEY");
  if (!key) throw new Error("GROQ_API_KEY not set");
  const client = new Groq({ apiKey: key });
  const m = model || getEnvVar("GROQ_MODEL") || "llama-3.1-8b-instant";

  const stream = await client.chat.completions.create({
    model: m,
    messages,
    temperature: 0.7,
    max_tokens: 4096,
    stream: true,
  });

  const encoder = new TextEncoder();
  return new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of stream) {
          const text = chunk.choices[0]?.delta?.content || "";
          if (text) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text })}\n\n`));
          }
        }
        controller.enqueue(encoder.encode(`data: [DONE]\n\n`));
      } catch (err) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: String(err) })}\n\n`));
        controller.enqueue(encoder.encode(`data: [DONE]\n\n`));
      }
      controller.close();
    },
  });
}

// ─── Provider: Gemini ───
async function callGemini(messages: LlmMessage[], model?: string): Promise<LlmResult> {
  const key = getEnvVar("GEMINI_API_KEY");
  if (!key) throw new Error("GEMINI_API_KEY not set");
  const m = model || getEnvVar("GEMINI_MODEL") || "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${key}`;
  const contents = messages
    .filter((msg) => msg.role !== "system")
    .map((msg) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content }],
    }));
  const systemInstruction = messages.find((msg) => msg.role === "system");
  const body: Record<string, unknown> = { contents };
  if (systemInstruction) body.systemInstruction = { parts: [{ text: systemInstruction.content }] };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  try {
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!resp.ok) throw new Error(`Gemini API error ${resp.status}`);
    const data = await resp.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    return { text, provider: "gemini", model: m, fallbackUsed: false };
  } finally {
    clearTimeout(timeout);
  }
}

// ─── Provider: Ollama (10s timeout per specs) ───
async function callOllama(messages: LlmMessage[], model?: string): Promise<LlmResult> {
  const baseUrl = getEnvVar("OLLAMA_URL") || getEnvVar("OLLAMA_BASE_URL") || "http://localhost:11434";
  const m = model || getEnvVar("OLLAMA_MODEL") || "qwen2.5-coder:7b";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000); // 10s timeout
  try {
    const resp = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: m, messages, stream: false }),
      signal: controller.signal,
    });
    if (!resp.ok) throw new Error(`Ollama error ${resp.status}`);
    const data = await resp.json();
    return { text: data.message?.content || "", provider: "ollama", model: m, fallbackUsed: false };
  } finally {
    clearTimeout(timeout);
  }
}

// ─── Router (non-streaming) ───
type ProviderFn = (messages: LlmMessage[], model?: string) => Promise<LlmResult>;

const PROVIDERS: Record<string, ProviderFn> = { groq: callGroq, gemini: callGemini, ollama: callOllama };

export async function routeLlm(messages: LlmMessage[], preferredProvider?: string): Promise<LlmResult> {
  // Groq first for speed, then Gemini for smarts, then Ollama for offline
  const orderStr = getEnvVar("LLM_ROUTER_ORDER") || "groq,gemini,ollama";
  const order = orderStr.split(",").map((s) => s.trim());
  const queue = preferredProvider && PROVIDERS[preferredProvider]
    ? [preferredProvider, ...order.filter((p) => p !== preferredProvider)]
    : order;

  let lastError: Error | null = null;
  let fallbackUsed = false;

  for (const name of queue) {
    const fn = PROVIDERS[name];
    if (!fn) continue;
    try {
      const result = await fn(messages);
      if (fallbackUsed) result.fallbackUsed = true;
      audit("llm.completed", { provider: name, model: result.model, fallbackUsed: result.fallbackUsed });
      return result;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      audit("llm.failed", { provider: name, reason: lastError.message });
      fallbackUsed = true;
    }
  }

  throw new Error(`No LLM provider available. ${lastError?.message || ""}`);
}

// ─── Streaming Router ───
export async function streamLlm(messages: LlmMessage[]): Promise<ReadableStream<Uint8Array>> {
  // Try Groq streaming first (fastest)
  const groqKey = getEnvVar("GROQ_API_KEY");
  if (groqKey) {
    try {
      return await streamGroq(messages);
    } catch (err) {
      audit("llm.failed", { provider: "groq-stream", reason: String(err) });
    }
  }

  // Fallback to non-streaming with Gemini/Ollama, then wrap as stream
  try {
    const result = await routeLlm(messages);
    const encoder = new TextEncoder();
    return new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: result.text })}\n\n`));
        controller.enqueue(encoder.encode(`data: [DONE]\n\n`));
        controller.close();
      },
    });
  } catch {
    const encoder = new TextEncoder();
    return new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: "No AI provider available. Add GROQ_API_KEY or GEMINI_API_KEY in Settings." })}\n\n`));
        controller.enqueue(encoder.encode(`data: [DONE]\n\n`));
        controller.close();
      },
    });
  }
}

export async function getLlmStatus(): Promise<{ provider: string; status: string; model: string }[]> {
  const orderStr = getEnvVar("LLM_ROUTER_ORDER") || "groq,gemini,ollama";
  const order = orderStr.split(",").map((s) => s.trim());
  const results: { provider: string; status: string; model: string }[] = [];
  for (const name of order) {
    if (name === "groq") {
      results.push({
        provider: "groq",
        status: getEnvVar("GROQ_API_KEY") ? "configured" : "not_configured",
        model: getEnvVar("GROQ_MODEL") || "llama-3.1-8b-instant",
      });
    } else if (name === "gemini") {
      results.push({
        provider: "gemini",
        status: getEnvVar("GEMINI_API_KEY") ? "configured" : "not_configured",
        model: getEnvVar("GEMINI_MODEL") || "gemini-2.5-flash",
      });
    } else if (name === "ollama") {
      results.push({
        provider: "ollama",
        status: getEnvVar("OLLAMA_URL") || getEnvVar("OLLAMA_BASE_URL") ? "configured" : "not_configured",
        model: getEnvVar("OLLAMA_MODEL") || "qwen2.5-coder:7b",
      });
    }
  }
  return results;
}
