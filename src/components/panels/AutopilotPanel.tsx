"use client";

import { useState, useEffect, useCallback } from "react";

interface AutopilotConfig {
  enabled: boolean;
  leadSearchEnabled: boolean;
  leadSearchNiche: string;
  leadSearchLocation: string;
  leadSearchCount: number;
  leadSearchIntervalMinutes: number;
  followUpEnabled: boolean;
  followUpIntervalHours: number;
  contentEnabled: boolean;
  contentTopic: string;
  contentPlatform: string;
  contentIntervalDays: number;
  briefingEnabled: boolean;
  lastLeadSearch: string | null;
  lastFollowUp: string | null;
  lastContent: string | null;
  lastBriefing: string | null;
}

export function AutopilotPanel() {
  const [config, setConfig] = useState<AutopilotConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchConfig = useCallback(async () => {
    try {
      const res = await fetch("/api/autopilot");
      const data = await res.json();
      setConfig(data.config);
    } catch (error) {
      console.error("Autopilot error:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchConfig(); }, [fetchConfig]);

  const toggleAutopilot = async () => {
    try {
      const res = await fetch("/api/autopilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle" }),
      });
      const data = await res.json();
      setConfig(data.config);
    } catch (error) {
      console.error("Toggle error:", error);
    }
  };

  const saveConfig = async () => {
    if (!config) return;
    setSaving(true);
    try {
      await fetch("/api/autopilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update", config }),
      });
    } catch (error) {
      console.error("Save error:", error);
    } finally {
      setSaving(false);
    }
  };

  const runNow = async () => {
    try {
      await fetch("/api/autopilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "run" }),
      });
      fetchConfig();
    } catch (error) {
      console.error("Run error:", error);
    }
  };

  if (loading) return <div className="text-[var(--jarvis-muted)] text-sm">Loading autopilot...</div>;
  if (!config) return <div className="text-[var(--jarvis-muted)] text-sm">Unable to load autopilot config.</div>;

  return (
    <div className="space-y-4">
      {/* Master toggle */}
      <div className="flex items-center justify-between p-3 bg-[rgba(0,0,0,0.2)] rounded-lg border border-[var(--jarvis-border)]">
        <div>
          <div className="font-medium text-sm text-[var(--jarvis-text)]">Autopilot</div>
          <div className="text-xs text-[var(--jarvis-muted)]">Jarvis runs your businesses automatically</div>
        </div>
        <button
          onClick={toggleAutopilot}
          className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            config.enabled
              ? "bg-green-600 text-white"
              : "bg-[var(--jarvis-panel)] text-[var(--jarvis-muted)] border border-[var(--jarvis-border)]"
          }`}
        >
          {config.enabled ? "ON" : "OFF"}
        </button>
      </div>

      {/* Lead Search */}
      <div className="p-3 bg-[rgba(0,0,0,0.2)] rounded-lg border border-[var(--jarvis-border)]">
        <div className="flex items-center justify-between mb-2">
          <div className="text-sm font-medium text-[var(--jarvis-text)]">🎯 Lead Search</div>
          <span className="text-xs text-[var(--jarvis-muted)]">Every {config.leadSearchIntervalMinutes / 60}h</span>
        </div>
        <div className="space-y-2">
          <div className="flex gap-2">
            <input type="text" placeholder="Niche (e.g. dental)" value={config.leadSearchNiche} onChange={(e) => setConfig({ ...config, leadSearchNiche: e.target.value })} className="flex-1 bg-[var(--jarvis-dark)] border border-[var(--jarvis-border)] rounded px-2 py-1 text-xs text-[var(--jarvis-text)]" />
            <input type="text" placeholder="Location" value={config.leadSearchLocation} onChange={(e) => setConfig({ ...config, leadSearchLocation: e.target.value })} className="flex-1 bg-[var(--jarvis-dark)] border border-[var(--jarvis-border)] rounded px-2 py-1 text-xs text-[var(--jarvis-text)]" />
          </div>
          <div className="flex gap-2 items-center">
            <input type="number" value={config.leadSearchCount} onChange={(e) => setConfig({ ...config, leadSearchCount: parseInt(e.target.value) || 10 })} className="w-20 bg-[var(--jarvis-dark)] border border-[var(--jarvis-border)] rounded px-2 py-1 text-xs text-[var(--jarvis-text)]" />
            <span className="text-xs text-[var(--jarvis-muted)]">leads per search</span>
          </div>
          {config.lastLeadSearch && <div className="text-xs text-[var(--jarvis-muted)]">Last: {new Date(config.lastLeadSearch).toLocaleString()}</div>}
        </div>
      </div>

      {/* Follow-ups */}
      <div className="p-3 bg-[rgba(0,0,0,0.2)] rounded-lg border border-[var(--jarvis-border)]">
        <div className="flex items-center justify-between mb-2">
          <div className="text-sm font-medium text-[var(--jarvis-text)]">📧 Follow-ups</div>
          <span className="text-xs text-[var(--jarvis-muted)]">Every {config.followUpIntervalHours}h</span>
        </div>
        <div className="text-xs text-[var(--jarvis-muted)]">Auto-drafts follow-ups for cold leads (max 3 per lead)</div>
        {config.lastFollowUp && <div className="text-xs text-[var(--jarvis-muted)] mt-1">Last: {new Date(config.lastFollowUp).toLocaleString()}</div>}
      </div>

      {/* Briefing */}
      <div className="p-3 bg-[rgba(0,0,0,0.2)] rounded-lg border border-[var(--jarvis-border)]">
        <div className="text-sm font-medium text-[var(--jarvis-text)]">📊 Daily Briefing</div>
        <div className="text-xs text-[var(--jarvis-muted)]">Morning/evening debrief on business status</div>
        {config.lastBriefing && <div className="text-xs text-[var(--jarvis-muted)] mt-1">Last: {new Date(config.lastBriefing).toLocaleString()}</div>}
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <button onClick={saveConfig} className="flex-1 py-2 rounded-lg text-sm font-medium bg-[var(--jarvis-cyan)] text-black hover:bg-[var(--jarvis-blue)] transition-colors">
          {saving ? "Saving..." : "Save Settings"}
        </button>
        <button onClick={runNow} className="flex-1 py-2 rounded-lg text-sm font-medium bg-[var(--jarvis-panel)] text-[var(--jarvis-cyan)] border border-[var(--jarvis-border)] hover:border-[var(--jarvis-cyan)] transition-colors">
          Run Now
        </button>
      </div>

      {/* What autopilot does */}
      <div className="p-3 bg-[rgba(0,212,255,0.05)] rounded-lg border border-[rgba(0,212,255,0.2)]">
        <div className="text-xs font-semibold text-[var(--jarvis-cyan)] mb-2">🤖 What Autopilot Does</div>
        <ul className="text-xs text-[var(--jarvis-text)] space-y-1">
          <li>• Finds new leads in your target niche automatically</li>
          <li>• Drafts outreach emails for every new lead</li>
          <li>• Sends follow-ups to cold leads (max 3 per lead)</li>
          <li>• Syncs everything to Google Sheets</li>
          <li>• Never contacts the same person twice</li>
          <li>• Gives you a morning/evening briefing</li>
          <li>• You approve emails before they're sent</li>
        </ul>
      </div>
    </div>
  );
}
