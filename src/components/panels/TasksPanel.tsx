"use client";

import { useState, useEffect } from "react";

interface Task {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  agentType: string;
  createdAt: string;
}

export function TasksPanel() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const res = await fetch("/api/tasks");
        const data = await res.json();
        setTasks(data.tasks || []);
      } catch (error) {
        console.error("Tasks error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchTasks();
  }, []);

  if (loading) return <div className="text-[var(--jarvis-muted)] text-sm">Loading tasks...</div>;

  const priorityColors: Record<string, string> = {
    urgent: "text-red-400 border-red-400",
    high: "text-orange-400 border-orange-400",
    medium: "text-yellow-400 border-yellow-400",
    low: "text-[var(--jarvis-muted)] border-[var(--jarvis-muted)]",
  };

  const statusIcons: Record<string, string> = {
    pending: "⏳",
    in_progress: "🔄",
    completed: "✅",
    failed: "❌",
  };

  return (
    <div className="space-y-4">
      {tasks.length === 0 ? (
        <div className="text-center text-[var(--jarvis-muted)] text-sm py-8">
          No tasks yet. Jarvis will create tasks automatically when you ask for automation.
        </div>
      ) : (
        <div className="space-y-2">
          {tasks.map((task) => (
            <div key={task.id} className="p-3 bg-[rgba(0,0,0,0.2)] rounded-lg border border-[var(--jarvis-border)]">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-2">
                  <span className="text-sm">{statusIcons[task.status] || "⏳"}</span>
                  <div>
                    <div className="font-medium text-sm text-[var(--jarvis-text)]">{task.title}</div>
                    {task.description && <div className="text-xs text-[var(--jarvis-muted)] mt-1">{task.description}</div>}
                    {task.agentType && <div className="text-xs text-[var(--jarvis-cyan)] mt-1">Agent: {task.agentType}</div>}
                  </div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded border ${priorityColors[task.priority] || priorityColors.medium}`}>
                  {task.priority}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
