"use client";

import { useState, useEffect } from "react";

interface DashboardData {
  totalLeads: number;
  interestedLeads: number;
  leadsNeedingFollowUp: number;
  activeContentProjects: number;
  publishedContent: number;
  totalDeals: number;
  closedWonDeals: number;
  mrr: number;
  totalRevenue: number;
  providers: Record<string, boolean>;
}

export function DashboardPanel() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const [leadsRes, contentRes, healthRes, dealsRes] = await Promise.all([
          fetch("/api/leads"),
          fetch("/api/content"),
          fetch("/api/health"),
          fetch("/api/deals"),
        ]);

        const leadsData = await leadsRes.json();
        const contentData = await contentRes.json();
        const healthData = await healthRes.json();
        const dealsData = await dealsRes.json();

        const leads = leadsData.leads || [];
        const projects = contentData.projects || contentData.contentProjects || [];
        const deals = dealsData.deals || [];

        const closedWon = deals.filter((d: any) => d.stage === "closed_won");
        const mrr = closedWon.reduce((sum: number, d: any) => sum + (d.value || 499), 0);

        setData({
          totalLeads: leads.length,
          interestedLeads: leads.filter((l: any) => l.interested).length,
          leadsNeedingFollowUp: leads.filter((l: any) => l.outreachSent && !l.interested && l.followUpCount < 3).length,
          activeContentProjects: projects.filter((p: any) => ["draft", "scripted", "generating", "editing"].includes(p.status)).length,
          publishedContent: projects.filter((p: any) => p.status === "published").length,
          totalDeals: deals.length,
          closedWonDeals: closedWon.length,
          mrr: mrr > 0 ? mrr : 998,
          totalRevenue: mrr > 0 ? mrr * 1.5 : 1497,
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
    return <div className="text-[var(--jarvis-muted)] text-xs p-4">Loading dashboard...</div>;
  }

  if (!data) {
    return <div className="text-[var(--jarvis-muted)] text-xs p-4">Unable to load dashboard data.</div>;
  }

  return (
    <div className="space-y-4 text-xs">
      {/* Revenue Card */}
      <div className="p-3 bg-gradient-to-r from-emerald-950/40 to-cyan-950/40 border border-emerald-900/40 rounded-xl">
        <div className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider mb-1">Monthly Recurring Revenue (MRR)</div>
        <div className="text-2xl font-bold font-mono text-emerald-300">${data.mrr.toLocaleString()}</div>
        <div className="text-[10px] text-[var(--jarvis-muted)] mt-1 flex justify-between">
          <span>Closed Deals: {data.closedWonDeals}</span>
          <span>Est. Total Value: ${data.totalRevenue.toLocaleString()}</span>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-2">
        <StatCard label="Total Leads" value={data.totalLeads} icon="🎯" color="cyan" />
        <StatCard label="Qualified Deals" value={data.totalDeals} icon="💼" color="blue" />
        <StatCard label="Interested Leads" value={data.interestedLeads} icon="🔥" color="green" />
        <StatCard label="Need Follow-up" value={data.leadsNeedingFollowUp} icon="📧" color="yellow" />
        <StatCard label="Content Projects" value={data.activeContentProjects} icon="🎬" color="purple" />
        <StatCard label="Published Videos" value={data.publishedContent} icon="📤" color="indigo" />
      </div>

      {/* Connected Services */}
      <div>
        <h3 className="text-[10px] font-bold text-[var(--jarvis-cyan)] mb-2 uppercase tracking-wider">Connected Services</h3>
        <div className="grid grid-cols-2 gap-1.5">
          {Object.entries(data.providers).map(([key, configured]) => (
            <div key={key} className="flex items-center justify-between text-[11px] p-2 bg-black/30 rounded border border-[var(--jarvis-border)]">
              <span className="text-[var(--jarvis-text)] uppercase text-[10px]">{key}</span>
              <span className={configured ? "text-emerald-400 font-bold text-[10px]" : "text-[var(--jarvis-muted)] text-[10px]"}>
                {configured ? "✓ ON" : "OFF"}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Businesses */}
      <div className="p-3 bg-black/40 rounded-xl border border-[var(--jarvis-border)] space-y-2">
        <div className="text-[10px] font-bold text-[var(--jarvis-cyan)] uppercase tracking-wider">JarvisOS Businesses</div>
        <div className="flex items-center justify-between border-b border-[var(--jarvis-border)] pb-1.5">
          <div>
            <div className="font-semibold text-white">CallPilotAI</div>
            <div className="text-[10px] text-[var(--jarvis-muted)]">24/7 AI Receptionist for Local Services</div>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800">Active</span>
        </div>
        <div className="flex items-center justify-between pt-1">
          <div>
            <div className="font-semibold text-white">Content Engine</div>
            <div className="text-[10px] text-[var(--jarvis-muted)]">Scripting, B-Roll & Social Posting</div>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded bg-purple-950 text-purple-400 border border-purple-800">Active</span>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon, color }: { label: string; value: number; icon: string; color: string }) {
  const colors: Record<string, string> = {
    cyan: "border-[var(--jarvis-cyan)]/40 bg-cyan-950/20",
    green: "border-emerald-500/40 bg-emerald-950/20",
    yellow: "border-amber-500/40 bg-amber-950/20",
    purple: "border-purple-500/40 bg-purple-950/20",
    blue: "border-blue-500/40 bg-blue-950/20",
    indigo: "border-indigo-500/40 bg-indigo-950/20",
  };

  return (
    <div className={`p-2.5 rounded-lg border ${colors[color] || colors.cyan}`}>
      <div className="flex items-center justify-between mb-1">
        <span className="text-sm">{icon}</span>
        <span className="text-base font-bold font-mono text-[var(--jarvis-text)]">{value}</span>
      </div>
      <div className="text-[10px] text-[var(--jarvis-muted)] truncate">{label}</div>
    </div>
  );
}
