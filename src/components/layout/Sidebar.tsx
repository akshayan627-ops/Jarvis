"use client";

interface SidebarProps {
  open: boolean;
  onToggle: () => void;
  onPanelSelect: (panel: string | null) => void;
  activePanel: string | null;
}

const PANELS = [
  { id: "dashboard", label: "Dashboard", icon: "📊" },
  { id: "leads", label: "Leads", icon: "🎯" },
  { id: "autopilot", label: "Autopilot", icon: "🤖" },
  { id: "content", label: "Content", icon: "🎬" },
  { id: "businesses", label: "Businesses", icon: "🏢" },
  { id: "tasks", label: "Tasks", icon: "✅" },
  { id: "approvals", label: "Approvals", icon: "⚡" },
  { id: "memory", label: "Memory", icon: "🧠" },
  { id: "settings", label: "Settings", icon: "⚙️" },
];

export function Sidebar({ open, onToggle, onPanelSelect, activePanel }: SidebarProps) {
  return (
    <div className={`flex-shrink-0 border-r border-[var(--jarvis-border)] bg-[var(--jarvis-panel)] transition-all duration-300 ${open ? "w-56" : "w-14"}`}>
      <div className="flex items-center justify-between p-3">
        {open && <span className="text-sm font-bold tracking-wider text-[var(--jarvis-cyan)]" style={{ textShadow: "0 0 10px var(--jarvis-glow)" }}>JARVIS</span>}
        <button onClick={onToggle} className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--jarvis-muted)] hover:text-[var(--jarvis-cyan)] hover:bg-[rgba(0,212,255,0.1)] transition-colors">
          {open ? "◀" : "▶"}
        </button>
      </div>
      <nav className="mt-2 space-y-1 px-2">
        {PANELS.map((panel) => (
          <button
            key={panel.id}
            onClick={() => onPanelSelect(activePanel === panel.id ? null : panel.id)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
              activePanel === panel.id
                ? "bg-[rgba(0,212,255,0.1)] text-[var(--jarvis-cyan)]"
                : "text-[var(--jarvis-muted)] hover:text-[var(--jarvis-text)] hover:bg-[rgba(255,255,255,0.05)]"
            }`}
            title={panel.label}
          >
            <span className="text-lg">{panel.icon}</span>
            {open && <span>{panel.label}</span>}
          </button>
        ))}
      </nav>
    </div>
  );
}
