"use client";

import { LeadsPanel } from "@/components/panels/LeadsPanel";
import { BusinessesPanel } from "@/components/panels/BusinessesPanel";
import { ContentPanel } from "@/components/panels/ContentPanel";
import { TasksPanel } from "@/components/panels/TasksPanel";
import { ApprovalsPanel } from "@/components/panels/ApprovalsPanel";
import { MemoryPanel } from "@/components/panels/MemoryPanel";
import { SettingsPanel } from "@/components/panels/SettingsPanel";
import { DashboardPanel } from "@/components/panels/DashboardPanel";
import { AutopilotPanel } from "@/components/panels/AutopilotPanel";

interface RightPanelProps {
  activePanel: string;
  onClose: () => void;
}

export function RightPanel({ activePanel, onClose }: RightPanelProps) {
  return (
    <div className="flex flex-col h-full bg-[var(--jarvis-panel)]">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--jarvis-border)]">
        <span className="text-sm font-medium text-[var(--jarvis-text)] capitalize">{activePanel}</span>
        <button onClick={onClose} className="w-6 h-6 rounded flex items-center justify-center text-[var(--jarvis-muted)] hover:text-[var(--jarvis-text)] transition-colors">✕</button>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        {activePanel === "dashboard" && <DashboardPanel />}
        {activePanel === "leads" && <LeadsPanel />}
        {activePanel === "autopilot" && <AutopilotPanel />}
        {activePanel === "businesses" && <BusinessesPanel />}
        {activePanel === "content" && <ContentPanel />}
        {activePanel === "tasks" && <TasksPanel />}
        {activePanel === "approvals" && <ApprovalsPanel />}
        {activePanel === "memory" && <MemoryPanel />}
        {activePanel === "settings" && <SettingsPanel />}
      </div>
    </div>
  );
}
