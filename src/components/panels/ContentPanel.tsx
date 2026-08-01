"use client";

import { useState, useEffect, useCallback } from "react";

interface ContentProject {
  id: string;
  title: string;
  type: string;
  platform: string;
  status: string;
  script: string;
  tags: string;
  createdAt: string;
}

export function ContentPanel() {
  const [projects, setProjects] = useState<ContentProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ topic: "", platform: "youtube" });

  const fetchProjects = useCallback(async () => {
    try {
      const res = await fetch("/api/content");
      const data = await res.json();
      setProjects(data.projects || []);
    } catch (error) {
      console.error("Content error:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchProjects();
  }, [fetchProjects]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch("/api/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, type: "video" }),
      });
      setForm({ topic: "", platform: "youtube" });
      setShowCreate(false);
      fetchProjects();
    } catch (error) {
      console.error("Create content error:", error);
    }
  };

  const statusColors: Record<string, string> = {
    draft: "text-[var(--jarvis-muted)]",
    generating: "text-yellow-400",
    editing: "text-[var(--jarvis-cyan)]",
    ready: "text-green-400",
    published: "text-purple-400",
  };

  if (loading) return <div className="text-[var(--jarvis-muted)] text-sm">Loading content...</div>;

  return (
    <div className="space-y-4">
      <button
        onClick={() => setShowCreate(!showCreate)}
        className="w-full py-2 px-3 rounded-lg bg-[var(--jarvis-cyan)] text-black text-sm font-medium hover:bg-[var(--jarvis-blue)] transition-colors"
      >
        {showCreate ? "Cancel" : "+ Create Content"}
      </button>

      {showCreate && (
        <form onSubmit={handleCreate} className="space-y-2 p-3 bg-[rgba(0,0,0,0.2)] rounded-lg">
          <input type="text" placeholder="Video topic" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} className="w-full bg-[var(--jarvis-dark)] border border-[var(--jarvis-border)] rounded px-3 py-1.5 text-sm text-[var(--jarvis-text)]" required />
          <select value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })} className="w-full bg-[var(--jarvis-dark)] border border-[var(--jarvis-border)] rounded px-3 py-1.5 text-sm text-[var(--jarvis-text)]">
            <option value="youtube">YouTube</option>
            <option value="tiktok">TikTok</option>
            <option value="instagram">Instagram Reels</option>
            <option value="twitter">Twitter/X</option>
            <option value="linkedin">LinkedIn</option>
            <option value="all">All Platforms</option>
          </select>
          <button type="submit" className="w-full py-2 rounded bg-[var(--jarvis-cyan)] text-black text-sm font-medium">Generate Script</button>
        </form>
      )}

      {projects.length === 0 ? (
        <div className="text-center text-[var(--jarvis-muted)] text-sm py-8">No content projects yet. Create one!</div>
      ) : (
        <div className="space-y-2">
          {projects.map((project) => (
            <div key={project.id} className="p-3 bg-[rgba(0,0,0,0.2)] rounded-lg border border-[var(--jarvis-border)]">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-medium text-sm text-[var(--jarvis-text)]">{project.title}</div>
                  <div className="text-xs text-[var(--jarvis-muted)]">
                    {project.platform} • {project.type}
                  </div>
                </div>
                <span className={`text-xs font-medium ${statusColors[project.status] || "text-[var(--jarvis-muted)]"}`}>
                  {project.status}
                </span>
              </div>
              {project.tags && (
                <div className="mt-2 text-xs text-[var(--jarvis-muted)]">🏷️ {project.tags}</div>
              )}
              {project.script && (
                <div className="mt-2 pt-2 border-t border-[var(--jarvis-border)]">
                  <div className="text-xs text-[var(--jarvis-muted)] mb-1">Script preview:</div>
                  <div className="text-xs text-[var(--jarvis-text)] line-clamp-3">{project.script.slice(0, 200)}...</div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
