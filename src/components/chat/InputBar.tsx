"use client";

import { useState, useEffect, useRef } from "react";

interface InputBarProps {
  onSend: (text: string) => void;
  onStartRecording: () => void;
  isListening: boolean;
  isProcessing: boolean;
}

export function InputBar({ onSend, onStartRecording, isListening, isProcessing }: InputBarProps) {
  const [text, setText] = useState("");
  const [mode, setMode] = useState<"voice" | "text">("voice");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.code === "Space") {
        e.preventDefault();
        if (mode === "voice") {
          setMode("text");
          setTimeout(() => inputRef.current?.focus(), 100);
        } else {
          setMode("voice");
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [mode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim()) { onSend(text); setText(""); }
  };

  return (
    <div className="flex items-center gap-2">
      {/* Mode toggle */}
      <button
        onClick={() => {
          if (mode === "voice") { setMode("text"); setTimeout(() => inputRef.current?.focus(), 100); }
          else { setMode("voice"); }
        }}
        className="w-10 h-10 rounded-full flex items-center justify-center border border-[var(--jarvis-border)] bg-[var(--jarvis-panel)] hover:border-[var(--jarvis-cyan)] transition-colors"
        title={mode === "voice" ? "Type instead (Ctrl+Space)" : "Voice mode (Ctrl+Space)"}
      >
        {mode === "voice" ? (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--jarvis-cyan)]">
            <path d="M12 20h.01M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 14 0M1.5 9.5a15 15 0 0 1 21 0" />
          </svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--jarvis-cyan)]">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        )}
      </button>

      {/* Text input */}
      {mode === "text" && (
        <form onSubmit={handleSubmit} className="flex-1 flex items-center">
          <input
            ref={inputRef}
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Ask Jarvis anything..."
            className="flex-1 bg-[var(--jarvis-panel)] border border-[var(--jarvis-border)] rounded-full px-5 py-2.5 text-sm text-[var(--jarvis-text)] placeholder-[var(--jarvis-muted)] focus:outline-none focus:border-[var(--jarvis-cyan)] transition-colors"
            disabled={isProcessing}
          />
          <button
            type="submit"
            disabled={!text.trim() || isProcessing}
            className="ml-2 w-10 h-10 rounded-full flex items-center justify-center bg-[var(--jarvis-cyan)] text-black disabled:opacity-30 hover:bg-[var(--jarvis-blue)] transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
            </svg>
          </button>
        </form>
      )}

      {/* Mic button */}
      {mode === "voice" && (
        <button
          onClick={onStartRecording}
          disabled={isProcessing}
          className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
            isListening
              ? "bg-[var(--jarvis-cyan)] text-black scale-110 shadow-[0_0_30px_var(--jarvis-glow)]"
              : "bg-[var(--jarvis-panel)] border-2 border-[var(--jarvis-border)] text-[var(--jarvis-cyan)] hover:border-[var(--jarvis-cyan)]"
          }`}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" y1="19" x2="12" y2="23" />
            <line x1="8" y1="23" x2="16" y2="23" />
          </svg>
        </button>
      )}
    </div>
  );
}
