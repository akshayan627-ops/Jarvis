"use client";

import { useState, useEffect } from "react";

interface DashboardData {
  totalLeads: number;
  interestedLeads: number;
  leadsNeedingFollowUp: number;
  activeContentProjects: number;
  publishedContent: number;
  providers: Record<string, boolean>;
}

export function DashboardPanel() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const [leadsRes, contentRes, healthRes] = await Promise.all([
          fetch("/api/leads"),
          fetch("/api/content"),
          fetch("/api/health"),
        ]);

        const leadsData = await leadsRes.json();
        const contentData = await contentRes.json();
        const healthData = await healthRes.json();

        const leads = leadsData.leads || [];
        const projects = contentData.projects || [];

        setData({
          totalLeads: leads.length,
          interestedLeads: leads.filter((l: any) => l.interested).length,
          leadsNeedingFollowUp: leads.filter((l: any) => l.outreachSent && !l.interested && l.followUpCount < 3).length,
          activeContentProjects: projects.filter((p: any) => ["draft", "generating", "editing"].includes(p.status)).length,
          publishedContent: projects.filter((p: any) => p.status === "published").length,
          providers: healthData.providers || {},
        });
      } catch (error) {
        console.error("Dashboard error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) {
    return <div className="text-[var(--jarvis-muted)] text-sm">Loading dashboard...</div>;
  }

  if (!data) {
    return <div className="text-[var(--jarvis-muted)] text-sm">Unable to load dashboard data.</div>;
  }

  return (
    <div className="space-y-4">
      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Total Leads" value={data.totalLeads} icon="🎯" color="cyan" />
        <StatCard label="Interested" value={data.interestedLeads} icon="🔥" color="green" />
        <StatCard label="Need Follow-up" value={data.leadsNeedingFollowUp} icon="📧" color="yellow" />
        <StatCard label="Content Projects" value={data.activeContentProjects} icon="🎬" color="purple" />
      </div>

      {/* Provider status */}
      <div>
        <h3 className="text-xs font-semibold text-[var(--jarvis-muted)] mb-2 uppercase tracking-wider">Connected Services</h3>
        <div className="space-y-2">
          {Object.entries(data.providers).map(([key, configured]) => (
            <div key={key} className="flex items-center justify-between text-xs p-2 bg-[rgba(0,0,0,0.2)] rounded">
              <span className="text-[var(--jarvis-text)]">{key.toUpperCase()}</span>
              <span className={configured ? "text-green-400" : "text-[var(--jarvis-muted)]"}>
                {configured ? "✓ Connected" : "○ Not configured"}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Quick actions */}
      <div>
        <h3 className="text-xs font-semibold text-[var(--jarvis-muted)] mb-2 uppercase tracking-wider">Quick Actions</h3>
        <div className="space-y-2">
          <QuickAction label="Find leads" command="Find 10 leads in my area" />
          <QuickAction label="Get briefing" command="Give me my daily briefing" />
          <QuickAction label="Create content" command="Create a viral video about AI" />
          <QuickAction label="Check follow-ups" command="Check which leads need follow-ups" />
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon, color }: { label: string; value: number; icon: string; color: string }) {
  const colors: Record<string, string> = {
    cyan: "border-[var(--jarvis-cyan)]",
    green: "border-green-400",
    yellow: "border-yellow-400",
    purple: "border-purple-400",
  };

  return (
    <div className={`p-3 bg-[rgba(0,0,0,0.2)] rounded-lg border ${colors[color] || colors.cyan}`}>
      <div className="text-lg mb-1">{icon}</div>
      <div className="text-xl font-bold text-[var(--jarvis-text)]">{value}</div>
      <div className="text-xs text-[var(--jarvis-muted)]">{label}</div>
    </div>
  );
}

function QuickAction({ label, command }: { label: string; command: string }) {
  return (
    <div className="p-2 bg-[rgba(0,0,0,0.2)] rounded text-xs">
      <div className="text-[var(--jarvis-text)] font-medium">{label}</div>
      <div className="text-[var(--jarvis-muted)]">&quot;{command}&quot;</div>
    </div>
  );
}
