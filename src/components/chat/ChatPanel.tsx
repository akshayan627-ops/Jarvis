"use client";

import { useRef, useEffect } from "react";
import { useJarvisStore } from "@/store/jarvis";

interface ChatPanelProps {
  messages: ReturnType<typeof useJarvisStore.getState>["messages"];
  isProcessing: boolean;
}

export function ChatPanel({ messages, isProcessing }: ChatPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-[var(--jarvis-border)] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-[var(--jarvis-cyan)]" />
          <span className="text-sm font-medium text-[var(--jarvis-text)]">Jarvis</span>
        </div>
        <span className="text-xs text-[var(--jarvis-muted)]">{messages.length} messages</span>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
              msg.role === "user"
                ? "bg-[var(--jarvis-cyan)] text-black"
                : "bg-[var(--jarvis-panel)] border border-[var(--jarvis-border)] text-[var(--jarvis-text)]"
            }`}>
              {/* Streaming indicator */}
              {msg.streaming && !msg.content && (
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-[var(--jarvis-cyan)] animate-bounce" />
                  <div className="w-2 h-2 rounded-full bg-[var(--jarvis-cyan)] animate-bounce" style={{ animationDelay: "0.1s" }} />
                  <div className="w-2 h-2 rounded-full bg-[var(--jarvis-cyan)] animate-bounce" style={{ animationDelay: "0.2s" }} />
                </div>
              )}
              <div className="whitespace-pre-wrap">
                {msg.content}
                {msg.streaming && <span className="inline-block w-1.5 h-4 bg-[var(--jarvis-cyan)] ml-0.5 animate-pulse" />}
              </div>

              {/* Lead widget */}
              {msg.widget?.type === "leads" && Array.isArray(msg.widget.data) && (
                <div className="mt-3 pt-3 border-t border-[var(--jarvis-border)]">
                  <div className="text-xs font-semibold text-[var(--jarvis-cyan)] mb-2">📋 {(msg.widget.data as any[]).length} Leads Found</div>
                  {(msg.widget.data as any[]).slice(0, 5).map((lead: any, i: number) => (
                    <div key={i} className="text-xs mb-1 p-2 bg-[rgba(0,212,255,0.05)] rounded">
                      <div className="font-medium">{lead.businessName}</div>
                      <div className="text-[var(--jarvis-muted)]">Score: {lead.score} | {lead.niche} | {lead.city}</div>
                      {lead.email && <div className="text-[var(--jarvis-cyan)]">✉ {lead.email}</div>}
                    </div>
                  ))}
                </div>
              )}

              {/* Research widget */}
              {msg.widget?.type === "research" && (
                <div className="mt-3 pt-3 border-t border-[var(--jarvis-border)]">
                  <div className="text-xs font-semibold text-[var(--jarvis-cyan)] mb-2">🔍 Research</div>
                  {(msg.widget.data as any).results?.slice(0, 3).map((r: any, i: number) => (
                    <div key={i} className="text-xs mb-1 p-2 bg-[rgba(0,212,255,0.05)] rounded">
                      <a href={r.url} target="_blank" className="font-medium text-[var(--jarvis-cyan)] hover:underline">{r.title}</a>
                      <div className="text-[var(--jarvis-muted)] line-clamp-2">{r.content?.slice(0, 150)}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Content widget */}
              {msg.widget?.type === "content" && (
                <div className="mt-3 pt-3 border-t border-[var(--jarvis-border)]">
                  <div className="text-xs font-semibold text-[var(--jarvis-cyan)] mb-2">🎬 Content Project</div>
                  <div className="text-xs p-2 bg-[rgba(0,212,255,0.05)] rounded">
                    <div className="font-medium">{(msg.widget.data as any).title}</div>
                    <div className="text-[var(--jarvis-muted)]">{(msg.widget.data as any).platform} | {(msg.widget.data as any).status}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}

        {isProcessing && !messages.some((m) => m.streaming) && (
          <div className="flex justify-start">
            <div className="bg-[var(--jarvis-panel)] border border-[var(--jarvis-border)] rounded-2xl px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-[var(--jarvis-cyan)] animate-bounce" />
                <div className="w-2 h-2 rounded-full bg-[var(--jarvis-cyan)] animate-bounce" style={{ animationDelay: "0.1s" }} />
                <div className="w-2 h-2 rounded-full bg-[var(--jarvis-cyan)] animate-bounce" style={{ animationDelay: "0.2s" }} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
