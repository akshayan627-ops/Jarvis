"use client";

import { useState, useEffect, useCallback } from "react";

interface Memory {
  id: string;
  content: string;
  category: string;
  source: string;
  pinned: boolean;
  tags: string;
  createdAt: string;
}

export function MemoryPanel() {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [newMemory, setNewMemory] = useState("");
  const [newCategory, setNewCategory] = useState("general");

  const fetchMemories = useCallback(async () => {
    try {
      const url = searchQuery ? `/api/memory?q=${encodeURIComponent(searchQuery)}` : "/api/memory";
      const res = await fetch(url);
      const data = await res.json();
      setMemories(data.memories || []);
    } catch (error) {
      console.error("Memory error:", error);
    } finally {
      setLoading(false);
    }
  }, [searchQuery]);

  useEffect(() => {
    void fetchMemories();
  }, [fetchMemories]);

  const handleAdd = async () => {
    if (!newMemory.trim()) return;
    try {
      await fetch("/api/memory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newMemory, category: newCategory }),
      });
      setNewMemory("");
      fetchMemories();
    } catch (error) {
      console.error("Add memory error:", error);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await fetch(`/api/memory?id=${id}`, { method: "DELETE" });
      fetchMemories();
    } catch (error) {
      console.error("Delete memory error:", error);
    }
  };

  if (loading) return <div className="text-[var(--jarvis-muted)] text-sm">Loading memories...</div>;

  const categoryColors: Record<string, string> = {
    general: "text-[var(--jarvis-muted)]",
    preference: "text-[var(--jarvis-cyan)]",
    business: "text-green-400",
    lead: "text-yellow-400",
    contact: "text-purple-400",
    instruction: "text-orange-400",
  };

  return (
    <div className="space-y-4">
      {/* Search */}
      <input
        type="text"
        placeholder="Search memories..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className="w-full bg-[var(--jarvis-dark)] border border-[var(--jarvis-border)] rounded px-3 py-1.5 text-sm text-[var(--jarvis-text)] placeholder-[var(--jarvis-muted)]"
      />

      {/* Add memory */}
      <div className="space-y-2">
        <textarea
          placeholder="Add a memory..."
          value={newMemory}
          onChange={(e) => setNewMemory(e.target.value)}
          className="w-full bg-[var(--jarvis-dark)] border border-[var(--jarvis-border)] rounded px-3 py-2 text-sm text-[var(--jarvis-text)] placeholder-[var(--jarvis-muted)] resize-none"
          rows={2}
        />
        <div className="flex gap-2">
          <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className="bg-[var(--jarvis-dark)] border border-[var(--jarvis-border)] rounded px-2 py-1 text-xs text-[var(--jarvis-text)]">
            <option value="general">General</option>
            <option value="preference">Preference</option>
            <option value="business">Business</option>
            <option value="lead">Lead</option>
            <option value="contact">Contact</option>
            <option value="instruction">Instruction</option>
          </select>
          <button onClick={handleAdd} className="px-3 py-1 rounded bg-[var(--jarvis-cyan)] text-black text-xs font-medium">Save</button>
        </div>
      </div>

      {/* Memories list */}
      {memories.length === 0 ? (
        <div className="text-center text-[var(--jarvis-muted)] text-sm py-8">No memories yet. Jarvis will remember important details from conversations.</div>
      ) : (
        <div className="space-y-2">
          {memories.map((memory) => (
            <div key={memory.id} className="p-3 bg-[rgba(0,0,0,0.2)] rounded-lg border border-[var(--jarvis-border)]">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="text-sm text-[var(--jarvis-text)]">{memory.content}</div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`text-xs ${categoryColors[memory.category] || categoryColors.general}`}>
                      {memory.category}
                    </span>
                    {memory.pinned && <span className="text-xs text-[var(--jarvis-cyan)]">📌 Pinned</span>}
                  </div>
                </div>
                <button onClick={() => handleDelete(memory.id)} className="text-xs text-red-400 hover:text-red-300 ml-2">✕</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
