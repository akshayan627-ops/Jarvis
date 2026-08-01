"use client";

import { useState, useEffect, useCallback } from "react";

interface Approval {
  id: string;
  actionType: string;
  description: string;
  status: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

export function ApprovalsPanel() {
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchApprovals = useCallback(async () => {
    try {
      const res = await fetch("/api/approvals?status=pending");
      const data = await res.json();
      setApprovals(data.approvals || []);
    } catch (error) {
      console.error("Approvals error:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchApprovals();
  }, [fetchApprovals]);

  const handleAction = async (id: string, status: "approved" | "rejected") => {
    try {
      await fetch("/api/approvals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      fetchApprovals();
    } catch (error) {
      console.error("Approval action error:", error);
    }
  };

  if (loading) return <div className="text-[var(--jarvis-muted)] text-sm">Loading approvals...</div>;

  return (
    <div className="space-y-4">
      {approvals.length === 0 ? (
        <div className="text-center text-[var(--jarvis-muted)] text-sm py-8">
          No pending approvals. Jarvis will ask for approval before sending emails or publishing content.
        </div>
      ) : (
        <div className="space-y-2">
          {approvals.map((approval) => (
            <div key={approval.id} className="p-3 bg-[rgba(0,0,0,0.2)] rounded-lg border border-[var(--jarvis-border)]">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-medium text-sm text-[var(--jarvis-text)]">{approval.actionType}</div>
                  <div className="text-xs text-[var(--jarvis-muted)] mt-1">{approval.description}</div>
                </div>
              </div>
              <div className="flex gap-2 mt-3">
                <button
                  onClick={() => handleAction(approval.id, "approved")}
                  className="px-3 py-1 rounded text-xs bg-green-600 text-white hover:bg-green-500 transition-colors"
                >
                  Approve
                </button>
                <button
                  onClick={() => handleAction(approval.id, "rejected")}
                  className="px-3 py-1 rounded text-xs bg-red-600 text-white hover:bg-red-500 transition-colors"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
