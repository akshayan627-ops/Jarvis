"use client";

import { useState, useEffect, useCallback } from "react";

interface Business {
  id: string;
  name: string;
  niche: string;
  website: string;
  phone: string;
  email: string;
  city: string;
  region: string;
  notes: string;
  tags: string;
}

export function BusinessesPanel() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", niche: "", website: "", phone: "", email: "", city: "", region: "", notes: "" });

  const fetchBusinesses = useCallback(async () => {
    try {
      const res = await fetch("/api/businesses");
      const data = await res.json();
      setBusinesses(data.businesses || []);
    } catch (error) {
      console.error("Businesses error:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchBusinesses();
  }, [fetchBusinesses]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch("/api/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      setForm({ name: "", niche: "", website: "", phone: "", email: "", city: "", region: "", notes: "" });
      setShowAdd(false);
      fetchBusinesses();
    } catch (error) {
      console.error("Add business error:", error);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await fetch(`/api/businesses?id=${id}`, { method: "DELETE" });
      fetchBusinesses();
    } catch (error) {
      console.error("Delete business error:", error);
    }
  };

  if (loading) return <div className="text-[var(--jarvis-muted)] text-sm">Loading businesses...</div>;

  return (
    <div className="space-y-4">
      <button
        onClick={() => setShowAdd(!showAdd)}
        className="w-full py-2 px-3 rounded-lg bg-[var(--jarvis-cyan)] text-black text-sm font-medium hover:bg-[var(--jarvis-blue)] transition-colors"
      >
        {showAdd ? "Cancel" : "+ Add Business"}
      </button>

      {showAdd && (
        <form onSubmit={handleAdd} className="space-y-2 p-3 bg-[rgba(0,0,0,0.2)] rounded-lg">
          <input type="text" placeholder="Business name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full bg-[var(--jarvis-dark)] border border-[var(--jarvis-border)] rounded px-3 py-1.5 text-sm text-[var(--jarvis-text)]" required />
          <input type="text" placeholder="Niche" value={form.niche} onChange={(e) => setForm({ ...form, niche: e.target.value })} className="w-full bg-[var(--jarvis-dark)] border border-[var(--jarvis-border)] rounded px-3 py-1.5 text-sm text-[var(--jarvis-text)]" />
          <input type="text" placeholder="Website" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="w-full bg-[var(--jarvis-dark)] border border-[var(--jarvis-border)] rounded px-3 py-1.5 text-sm text-[var(--jarvis-text)]" />
          <input type="text" placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full bg-[var(--jarvis-dark)] border border-[var(--jarvis-border)] rounded px-3 py-1.5 text-sm text-[var(--jarvis-text)]" />
          <input type="text" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full bg-[var(--jarvis-dark)] border border-[var(--jarvis-border)] rounded px-3 py-1.5 text-sm text-[var(--jarvis-text)]" />
          <input type="text" placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full bg-[var(--jarvis-dark)] border border-[var(--jarvis-border)] rounded px-3 py-1.5 text-sm text-[var(--jarvis-text)]" />
          <button type="submit" className="w-full py-2 rounded bg-[var(--jarvis-cyan)] text-black text-sm font-medium">Save</button>
        </form>
      )}

      {businesses.length === 0 ? (
        <div className="text-center text-[var(--jarvis-muted)] text-sm py-8">No businesses yet. Add one or find leads!</div>
      ) : (
        <div className="space-y-2">
          {businesses.map((biz) => (
            <div key={biz.id} className="p-3 bg-[rgba(0,0,0,0.2)] rounded-lg border border-[var(--jarvis-border)]">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-medium text-sm text-[var(--jarvis-text)]">{biz.name}</div>
                  <div className="text-xs text-[var(--jarvis-muted)]">{biz.niche} • {biz.city}</div>
                  {biz.email && <div className="text-xs text-[var(--jarvis-cyan)]">✉ {biz.email}</div>}
                </div>
                <button onClick={() => handleDelete(biz.id)} className="text-xs text-red-400 hover:text-red-300">✕</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
