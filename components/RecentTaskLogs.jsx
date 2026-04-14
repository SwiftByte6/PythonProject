"use client";

import React, { useMemo } from "react";
import { FiActivity, FiClock, FiCheckCircle, FiEdit3 } from "react-icons/fi";

export default function RecentTaskLogs({ todos = [], goals = [] }) {
  const formatTime = (isoString) => {
    if (!isoString) return "Just now";
    const date = new Date(isoString);
    const diff = Date.now() - date.getTime();
    const mins = Math.floor(diff / 60000);
    const hrs = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    if (hrs < 24) return `${hrs}h ago`;
    if (days === 1) return "Yesterday";
    return `${days}d ago`;
  };

  const logs = useMemo(() => {
    const items = [];
    
    todos
      .filter(t => t.completed)
      .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
      .slice(0, 2)
      .forEach(t => {
        items.push({
          id: `t-${t.id}`,
          action: `Completed "${t.title}"`,
          time: formatTime(t.updated_at),
          type: "complete",
          icon: <FiCheckCircle />,
        });
      });
    
    goals
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 1)
      .forEach(g => {
        items.push({
          id: `g-${g.id}`,
          action: `Goal: "${g.title}"`,
          time: formatTime(g.created_at),
          type: "activity",
          icon: <FiEdit3 />,
        });
      });
    
    if (items.length === 0) {
      items.push({
        id: "empty",
        action: "No recent activity",
        time: "Create goals or complete tasks",
        type: "activity",
        icon: <FiActivity />,
      });
    }
    
    return items.slice(0, 4);
  }, [todos, goals]);

  return (
    <div className="w-full">
      <h4 className="text-xl font-black text-black mb-4">Recent Task Logs</h4>
      <div className="space-y-2.5">
        {logs.map((log) => (
          <div 
            key={log.id} 
            className="flex items-center justify-between border-2 border-black/20 bg-[#f5f5f5] hover:bg-[#e8eef9] px-4 py-3 transition-colors group"
          >
            <div className="flex items-center gap-3.5">
              <div className={`p-2 rounded-xl scale-90 group-hover:scale-100 transition-transform ${
                log.type === "complete" ? "bg-green-500/20 text-green-400" :
                log.type === "edit" ? "bg-blue-500/20 text-blue-400" :
                "bg-purple-500/20 text-purple-400"
              }`}>
                {log.icon}
              </div>
              <div>
                <div className="text-sm font-bold text-black/85 leading-tight">{log.action}</div>
                <div className="text-[11px] text-black/55 mt-0.5">{log.time}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
