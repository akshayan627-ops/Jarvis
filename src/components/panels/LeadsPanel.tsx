"use client";

import { useState, useEffect } from "react";

interface Lead {
  id: string;
  businessName: string;
  niche: string;
  website: string;
  phone: string;
  email: string;
  city: string;
  region: string;
  score: number;
  status: string;
  outreachSent: boolean;
  outreachDraft: string;
  interested: boolean;
  followUpCount: number;
  createdAt: string;
}

export function LeadsPanel() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    const fetchLeads = async () => {
      try {
        const res = await fetch("/api/leads");
        const data = await res.json();
        setLeads(data.leads || []);
      } catch (error) {
        console.error("Leads error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchLeads();
  }, []);

  const filtered = filter === "all" ? leads : leads.filter((l) => {
    if (filter === "interested") return l.interested;
    if (filter === "followup") return l.outreachSent && !l.interested && l.followUpCount < 3;
    if (filter === "new") return l.status === "new";
    return true;
  });

  if (loading) return <div className="text-[var(--jarvis-muted)] text-sm">Loading leads...</div>;

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        {["all", "new", "interested", "followup"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1 rounded-full text-xs transition-colors ${
              filter === f
                ? "bg-[var(--jarvis-cyan)] text-black"
                : "bg-[rgba(0,0,0,0.2)] text-[var(--jarvis-muted)] hover:text-[var(--jarvis-text)]"
            }`}
          >
            {f === "all" ? `All (${leads.length})` : f === "followup" ? `Follow-up` : f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Leads list */}
      {filtered.length === 0 ? (
        <div className="text-center text-[var(--jarvis-muted)] text-sm py-8">
          {leads.length === 0 ? "No leads yet. Ask Jarvis to find leads!" : "No leads match this filter."}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((lead) => (
            <div key={lead.id} className="p-3 bg-[rgba(0,0,0,0.2)] rounded-lg border border-[var(--jarvis-border)]">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-medium text-sm text-[var(--jarvis-text)]">{lead.businessName}</div>
                  <div className="text-xs text-[var(--jarvis-muted)]">
                    {lead.niche} • {lead.city || lead.region}
                  </div>
                  {lead.email && <div className="text-xs text-[var(--jarvis-cyan)] mt-1">✉ {lead.email}</div>}
                  {lead.phone && <div className="text-xs text-[var(--jarvis-muted)]">📞 {lead.phone}</div>}
                </div>
                <div className="text-right">
                  <div className={`text-xs font-bold ${lead.score >= 70 ? "text-green-400" : lead.score >= 50 ? "text-yellow-400" : "text-[var(--jarvis-muted)]"}`}>
                    {lead.score}/100
                  </div>
                  <div className={`text-xs mt-1 ${lead.interested ? "text-green-400" : lead.status === "new" ? "text-[var(--jarvis-cyan)]" : "text-[var(--jarvis-muted)]"}`}>
                    {lead.interested ? "🔥 Interested" : lead.status}
                  </div>
                </div>
              </div>
              {lead.outreachDraft && (
                <div className="mt-2 pt-2 border-t border-[var(--jarvis-border)]">
                  <div className="text-xs text-[var(--jarvis-muted)] mb-1">Outreach Draft:</div>
                  <div className="text-xs text-[var(--jarvis-text)] line-clamp-2">{lead.outreachDraft.slice(0, 150)}...</div>
                </div>
              )}
              {lead.followUpCount > 0 && (
                <div className="text-xs text-[var(--jarvis-muted)] mt-1">Follow-ups sent: {lead.followUpCount}/3</div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
