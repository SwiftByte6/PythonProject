"use client";

import React from "react";
import { FiActivity, FiClock, FiCheckCircle, FiEdit3 } from "react-icons/fi";

export default function RecentTaskLogs() {
  const logs = [
    { id: 1, action: "Completed Web Dashboard redesign", time: "2 hrs ago", type: "complete", icon: <FiCheckCircle /> },
    { id: 2, action: "Updated mobile app assets", time: "5 hrs ago", type: "edit", icon: <FiEdit3 /> },
    { id: 3, action: "Fixed authentication layout bug", time: "Yesterday", type: "activity", icon: <FiActivity /> },
    { id: 4, action: "Daily standup meeting", time: "Yesterday", type: "activity", icon: <FiClock /> },
  ];

  return (
    <div className="w-full">
      <h4 className="text-xl font-black text-white/90 mb-4">Recent Task Logs</h4>
      <div className="space-y-2.5">
        {logs.map((log) => (
          <div 
            key={log.id} 
            className="flex items-center justify-between rounded-2xl bg-white/10 hover:bg-white/15 border border-white/5 px-4 py-3 transition-colors group"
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
                <div className="text-sm font-bold text-white/85 leading-tight">{log.action}</div>
                <div className="text-[11px] text-white/50 mt-0.5">{log.time}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
