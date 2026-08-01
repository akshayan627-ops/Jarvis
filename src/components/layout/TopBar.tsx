"use client";

interface TopBarProps {
  onToggleSidebar: () => void;
  onToggleChat: () => void;
  chatOpen: boolean;
  autopilot?: { enabled: boolean };
}

export function TopBar({ onToggleSidebar, onToggleChat, chatOpen, autopilot }: TopBarProps) {
  return (
    <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--jarvis-border)] bg-[var(--jarvis-panel)]">
      <div className="flex items-center gap-3">
        <button onClick={onToggleSidebar} className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--jarvis-muted)] hover:text-[var(--jarvis-cyan)] transition-colors" title="Toggle sidebar">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
        <span className="text-xs text-[var(--jarvis-muted)]">JarvisOS</span>
        {autopilot?.enabled && (
          <div className="flex items-center gap-1.5 bg-green-900/30 px-2 py-0.5 rounded-full">
            <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            <span className="text-xs text-green-400">AUTO</span>
          </div>
        )}
      </div>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-green-400" />
          <span className="text-xs text-[var(--jarvis-muted)]">Online</span>
        </div>
        <button onClick={onToggleChat} className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${chatOpen ? "text-[var(--jarvis-cyan)] bg-[rgba(0,212,255,0.1)]" : "text-[var(--jarvis-muted)] hover:text-[var(--jarvis-cyan)]"}`} title="Toggle chat">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        </button>
      </div>
    </div>
  );
}
