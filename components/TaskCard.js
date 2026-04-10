"use client";

import GlassCard from "./GlassCard";

const priorityColors = {
  high: "bg-pink-500 border-pink-500",
  medium: "bg-amber-500 border-amber-500",
  low: "bg-emerald-500 border-emerald-500",
};

export default function TaskCard({ title, subtitle, progress = 0, priority = "medium", status = "In Progress", onToggle }) {
  const isDone = status === "Done";
  const priorityColorClass = priorityColors[priority] || priorityColors.medium;

  return (
    <GlassCard hover className="animate-fade-in p-4">
      <div className="flex items-start gap-3">
        {/* Checkbox */}
        <div
          onClick={onToggle}
          className={`
            w-5.5 h-5.5 rounded-[7px] mt-0.5 border-2 flex items-center justify-center cursor-pointer transition-all shrink-0
            ${priorityColorClass}
            ${isDone ? "bg-opacity-100" : "bg-transparent"}
          `}
        >
          {isDone && <span className="text-white text-[12px] font-bold">✓</span>}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-center mb-1">
            <h4 className={`text-sm font-semibold text-slate-200 transition-opacity ${isDone ? "line-through opacity-50" : ""}`}>
              {title}
            </h4>
            <span className={`
              text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border
              ${priority === "high" ? "bg-pink-500/20 text-pink-400 border-pink-500/30" : 
                priority === "low" ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" : 
                "bg-amber-500/20 text-amber-400 border-amber-500/30"}
            `}>
              {priority}
            </span>
          </div>

          {subtitle && (
            <p className="text-[12px] text-slate-400 opacity-60 mb-2 truncate">{subtitle}</p>
          )}

          {progress > 0 && (
            <div className="flex items-center gap-2.5">
              <div className="flex-1 h-1.5 rounded-full bg-slate-200/10 overflow-hidden">
                <div 
                   className="h-full bg-gradient-to-r from-violet-600 to-pink-500 transition-all duration-1000"
                   style={{ width: `${progress}%` }}
                />
              </div>
              <span className="text-[11px] font-bold text-violet-400">{progress}%</span>
            </div>
          )}
        </div>
      </div>
    </GlassCard>
  );
}
