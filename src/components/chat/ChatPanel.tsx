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
          <span className="text-sm font-medium text-[var(--jarvis-text)]">Jarvis Assistant</span>
        </div>
        <span className="text-xs text-[var(--jarvis-muted)]">{messages.length} messages</span>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
              msg.role === "user"
                ? "bg-[var(--jarvis-cyan)] text-black font-medium"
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

              {/* Weather Widget */}
              {msg.widget?.type === "weather" && (
                <div className="mt-3 pt-3 border-t border-[var(--jarvis-border)] bg-cyan-950/20 p-3 rounded-lg border">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs text-[var(--jarvis-muted)]">{(msg.widget.data as any).location}</div>
                      <div className="text-xl font-bold text-[var(--jarvis-cyan)]">{(msg.widget.data as any).temperature}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-semibold">{ (msg.widget.data as any).condition }</div>
                      <div className="text-[10px] text-[var(--jarvis-muted)]">Wind: {(msg.widget.data as any).wind}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Time Widget */}
              {msg.widget?.type === "time" && (
                <div className="mt-3 pt-3 border-t border-[var(--jarvis-border)] bg-cyan-950/20 p-3 rounded-lg border">
                  <div className="text-xs text-[var(--jarvis-muted)]">{(msg.widget.data as any).location}</div>
                  <div className="text-2xl font-mono font-bold text-[var(--jarvis-cyan)]">{(msg.widget.data as any).time}</div>
                  <div className="text-xs text-[var(--jarvis-muted)]">{(msg.widget.data as any).date}</div>
                </div>
              )}

              {/* Earnings Widget */}
              {msg.widget?.type === "earnings" && (
                <div className="mt-3 pt-3 border-t border-[var(--jarvis-border)] bg-emerald-950/20 p-3 rounded-lg border border-emerald-900/30">
                  <div className="text-xs font-semibold text-emerald-400 mb-2">💰 Business Revenue Summary</div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <div className="text-[var(--jarvis-muted)]">Total Revenue</div>
                      <div className="font-bold text-emerald-300">${(msg.widget.data as any).totalRevenue?.toLocaleString()}</div>
                    </div>
                    <div>
                      <div className="text-[var(--jarvis-muted)]">MRR</div>
                      <div className="font-bold text-emerald-300">${(msg.widget.data as any).monthlyRecurringRevenue?.toLocaleString()}</div>
                    </div>
                    <div>
                      <div className="text-[var(--jarvis-muted)]">CallPilotAI</div>
                      <div className="font-bold text-cyan-300">${(msg.widget.data as any).callPilotRevenue?.toLocaleString()}</div>
                    </div>
                    <div>
                      <div className="text-[var(--jarvis-muted)]">Content Biz</div>
                      <div className="font-bold text-cyan-300">${(msg.widget.data as any).contentRevenue?.toLocaleString()}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Deals Widget */}
              {msg.widget?.type === "deals" && Array.isArray(msg.widget.data) && (
                <div className="mt-3 pt-3 border-t border-[var(--jarvis-border)]">
                  <div className="text-xs font-semibold text-[var(--jarvis-cyan)] mb-2">💼 Qualified Local Deals ({(msg.widget.data as any[]).length})</div>
                  {(msg.widget.data as any[]).slice(0, 5).map((deal: any, i: number) => (
                    <div key={i} className="text-xs mb-1.5 p-2 bg-[rgba(0,212,255,0.05)] rounded border border-[var(--jarvis-border)]">
                      <div className="font-medium text-[var(--jarvis-text)]">{deal.businessName}</div>
                      <div className="text-[var(--jarvis-muted)] flex justify-between">
                        <span>{deal.niche} • {deal.city}</span>
                        <span className="text-[var(--jarvis-cyan)] font-mono">${deal.value}/mo</span>
                      </div>
                      <div className="text-[10px] mt-1 text-emerald-400">Stage: {deal.stage}</div>
                    </div>
                  ))}
                </div>
              )}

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
                      <a href={r.url} target="_blank" rel="noopener noreferrer" className="font-medium text-[var(--jarvis-cyan)] hover:underline">{r.title}</a>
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
