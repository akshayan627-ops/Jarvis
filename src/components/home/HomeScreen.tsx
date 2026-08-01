"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useJarvisStore } from "@/store/jarvis";
import { Orb } from "./Orb";
import { InputBar } from "@/components/chat/InputBar";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { RightPanel } from "@/components/layout/RightPanel";
import { WebcamFeed } from "@/components/webcam/WebcamFeed";

export function HomeScreen() {
  const {
    messages, isProcessing, chatOpen, isListening, isSpeaking,
    webcamActive, activePanel, sidebarOpen, autopilot,
    addMessage, updateMessage, setProcessing, setChatOpen, setListening, setSpeaking,
    setWebcamActive, setActivePanel, setSidebarOpen, setAutopilot, setProviderStatus,
  } = useJarvisStore();

  const [firstLoginToday, setFirstLoginToday] = useState(false);
  const [briefingShown, setBriefingShown] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const recognitionRef = useRef<any>(null);
  const sendMessageRef = useRef<(text: string) => void>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const autopilotIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Initialize first login
  const [initialized] = useState(() => {
    if (typeof window === "undefined") return false;
    const lastLogin = localStorage.getItem("jarvis_last_login");
    const today = new Date().toDateString();
    if (lastLogin !== today) {
      localStorage.setItem("jarvis_last_login", today);
      return true;
    }
    return false;
  });

  useEffect(() => {
    if (initialized) setFirstLoginToday(true);
  }, [initialized]);

  // Fetch provider status
  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const resp = await fetch("/api/health");
        const data = await resp.json();
        if (data.providers) {
          setProviderStatus(
            Object.entries(data.providers).map(([provider, configured]) => ({
              provider, status: configured ? "configured" : "not_configured", model: "",
            }))
          );
        }
      } catch {}
    };
    void fetchStatus();
    const interval = setInterval(fetchStatus, 30000);
    return () => clearInterval(interval);
  }, [setProviderStatus]);

  // Speak function
  const speak = useCallback((text: string) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    // Try Piper first
    fetch("/api/voice/piper", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: text.slice(0, 500) }),
    }).catch(() => {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1;
      utterance.pitch = 0.9;
      utterance.onstart = () => setSpeaking(true);
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(utterance);
    });
  }, [setSpeaking]);

  // ─── Send message with STREAMING ───
  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || isProcessing) return;

    addMessage({ role: "user", content: text });
    setProcessing(true);

    const lower = text.toLowerCase();

    // Quick UI commands
    if (lower.includes("show chat") || lower.includes("open messages")) { setChatOpen(true); setProcessing(false); return; }
    if (lower.includes("hide chat") || lower.includes("close messages")) { setChatOpen(false); setProcessing(false); return; }

    // Webcam
    if (/\b(camera|webcam|look at)\b/.test(lower)) {
      const turnOn = !/\b(off|stop|close|disable)\b/.test(lower);
      setWebcamActive(turnOn);
      addMessage({ role: "assistant", content: turnOn ? "Camera on." : "Camera off." });
      setProcessing(false);
      return;
    }

    // ─── Try streaming chat ───
    try {
      const resp = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, stream: true }),
      });

      const contentType = resp.headers.get("content-type") || "";

      // If server returned JSON (fast-path intents), handle directly
      if (contentType.includes("application/json")) {
        const data = await resp.json();
        const response = data.response || data.error || "Couldn't process that.";
        addMessage({
          role: "assistant",
          content: response,
          actions: data.actions,
          widget: data.weather ? { type: "weather", data: data.weather } :
                  data.time ? { type: "time", data: data.time } :
                  data.earnings ? { type: "earnings", data: data.earnings } :
                  data.deals ? { type: "deals", data: data.deals } :
                  data.leads ? { type: "leads", data: data.leads } :
                  data.research ? { type: "research", data: data.research } :
                  data.audit ? { type: "audit", data: data.audit } :
                  data.contentProject ? { type: "content", data: data.contentProject } :
                  data.followUps ? { type: "followups", data: data.followUps } :
                  undefined,
        });
        if (!lower.includes("silent") && !lower.includes("quiet")) speak(response);
        setChatOpen(true);
        setProcessing(false);
        return;
      }

      // ─── SSE streaming response ───
      const assistantMsgId = crypto.randomUUID();
      addMessage({ role: "assistant", content: "", streaming: true, id: assistantMsgId } as any);

      const reader = resp.body?.getReader();
      if (!reader) { setProcessing(false); return; }

      const decoder = new TextDecoder();
      let fullText = "";
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6).trim();
          if (data === "[DONE]") continue;
          try {
            const parsed = JSON.parse(data);
            if (parsed.text) {
              fullText += parsed.text;
              updateMessage(assistantMsgId, { content: fullText, streaming: true });
            }
          } catch {}
        }
      }

      // Finalize message
      updateMessage(assistantMsgId, { content: fullText, streaming: false });
      if (!lower.includes("silent") && !lower.includes("quiet")) speak(fullText);
      setChatOpen(true);
    } catch {
      addMessage({ role: "assistant", content: "Something went wrong. Try again." });
    } finally {
      setProcessing(false);
    }
  }, [isProcessing, addMessage, updateMessage, setProcessing, setChatOpen, setWebcamActive, speak]);

  // Keep ref in sync
  useEffect(() => { sendMessageRef.current = sendMessage; }, [sendMessage]);

  // Auto-briefing on first login
  useEffect(() => {
    if (firstLoginToday && !briefingShown) {
      const timer = setTimeout(async () => {
        try {
          const resp = await fetch("/api/briefing");
          const data = await resp.json();
          if (data.briefing) {
            addMessage({ role: "assistant", content: data.briefing });
            setChatOpen(true);
          }
        } catch {}
        setBriefingShown(true);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [firstLoginToday, briefingShown, addMessage, setChatOpen]);

  // Browser speech fallback
  const startBrowserSpeechRecognition = useCallback(() => {
    if (typeof window === "undefined" || !("webkitSpeechRecognition" in window || "SpeechRecognition" in window)) {
      addMessage({ role: "assistant", content: "Speech recognition not available. Add GROQ_API_KEY for Whisper, or type your message." });
      return;
    }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.onstart = () => setListening(true);
    recognition.onend = () => { setListening(false); setMicLevel(0); };
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setMicLevel(0.5 + Math.random() * 0.5);
      if (event.results[0].isFinal) sendMessageRef.current?.(transcript);
    };
    recognition.onerror = () => { setListening(false); setMicLevel(0); };
    recognitionRef.current = recognition;
    recognition.start();
  }, [setListening, setMicLevel, addMessage]);

  // ─── Groq Whisper Audio Recording ───
  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mediaRecorder = new MediaRecorder(stream, { mimeType: "audio/webm;codecs=opus" });
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setListening(false);
        setMicLevel(0);

        if (audioChunksRef.current.length === 0) return;

        const blob = new Blob(audioChunksRef.current, { type: "audio/webm;codecs=opus" });
        const formData = new FormData();
        formData.append("file", blob, "recording.webm");

        try {
          const resp = await fetch("/api/voice/stt", { method: "POST", body: formData });
          const data = await resp.json();
          if (data.text) {
            sendMessageRef.current?.(data.text);
          } else {
            addMessage({ role: "assistant", content: "I couldn't hear you clearly. Try again or type your message." });
          }
        } catch {
          addMessage({ role: "assistant", content: "Whisper unavailable. Add GROQ_API_KEY for accurate speech recognition, or type your message." });
        }
      };

      mediaRecorderRef.current = mediaRecorder;
      setListening(true);
      mediaRecorder.start();

      // Mic level animation
      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const levelInterval = setInterval(() => {
        analyser.getByteFrequencyData(dataArray);
        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        setMicLevel(avg / 128);
      }, 100);

      setTimeout(() => {
        if (mediaRecorderRef.current?.state === "recording") {
          mediaRecorderRef.current.stop();
          clearInterval(levelInterval);
        }
      }, 30000);
    } catch {
      startBrowserSpeechRecognition();
    }
  }, [setListening, setMicLevel, addMessage, startBrowserSpeechRecognition]);

  // Orb click handler
  const handleOrbClick = () => {
    if (isListening && mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    } else if (isListening) {
      recognitionRef.current?.stop();
    } else {
      void startRecording();
    }
  };

  // ─── Autopilot ───
  useEffect(() => {
    if (autopilot.enabled) {
      const run = async () => {
        try {
          const resp = await fetch("/api/autopilot", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "run" }),
          });
          const data = await resp.json();
          if (data.results?.length > 0) {
            setAutopilot({ lastRun: new Date().toISOString(), results: data.results });
          }
        } catch {}
      };
      void run();
      autopilotIntervalRef.current = setInterval(run, 5 * 60 * 1000);
    }
    return () => {
      if (autopilotIntervalRef.current) clearInterval(autopilotIntervalRef.current);
    };
  }, [autopilot.enabled, setAutopilot]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--jarvis-dark)]">
      <Sidebar open={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} onPanelSelect={setActivePanel} activePanel={activePanel} />
      <div className="flex flex-1 flex-col relative">
        <TopBar onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} onToggleChat={() => setChatOpen(!chatOpen)} chatOpen={chatOpen} autopilot={autopilot} />
        <div className="flex flex-1 overflow-hidden">
          {chatOpen && (
            <div className="w-[400px] border-r border-[var(--jarvis-border)] flex-shrink-0" style={{ animation: "slideIn 0.3s ease-out" }}>
              <ChatPanel messages={messages} isProcessing={isProcessing} />
            </div>
          )}
          <div className="flex-1 flex flex-col items-center justify-center relative">
            {webcamActive && (
              <div className="absolute top-4 right-4 z-10" style={{ animation: "fadeIn 0.3s ease-out" }}>
                <WebcamFeed />
              </div>
            )}
            {/* Autopilot indicator */}
            {autopilot.enabled && (
              <div className="absolute top-4 left-4 z-10 flex items-center gap-2 bg-black/50 px-3 py-1.5 rounded-full">
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                <span className="text-xs text-green-400">AUTOPILOT</span>
              </div>
            )}
            <div className="flex flex-col items-center gap-6">
              <Orb isListening={isListening} isSpeaking={isSpeaking} isProcessing={isProcessing} micLevel={micLevel} onClick={handleOrbClick} />
              <div className="text-[var(--jarvis-muted)] text-sm">
                {isListening ? "Listening..." : isProcessing ? "Thinking..." : isSpeaking ? "Speaking..." : "Click the orb to talk"}
              </div>
            </div>
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-[600px] max-w-[90vw]">
              <InputBar onSend={sendMessage} onStartRecording={startRecording} isListening={isListening} isProcessing={isProcessing} />
            </div>
          </div>
          {activePanel && (
            <div className="w-[380px] border-l border-[var(--jarvis-border)] flex-shrink-0" style={{ animation: "slideInRight 0.3s ease-out" }}>
              <RightPanel activePanel={activePanel} onClose={() => setActivePanel(null)} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
