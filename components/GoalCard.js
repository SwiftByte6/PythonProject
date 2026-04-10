"use client";

import GlassCard from "./GlassCard";

export default function GoalCard({ title, icon = "🎯", progress = 0, target, current, color = "purple" }) {
  const colors = {
    purple: "from-violet-600 to-violet-400 shadow-violet-500/40",
    pink: "from-pink-600 to-pink-400 shadow-pink-500/40",
    blue: "from-blue-600 to-blue-400 shadow-blue-500/40",
    teal: "from-teal-600 to-teal-400 shadow-teal-500/40",
  };

  const selectedColor = colors[color] || colors.purple;

  return (
    <GlassCard hover className="animate-fade-in p-[18px]">
      <div className="flex items-center gap-3.5 mb-3.5">
        <div className="w-11 h-11 rounded-xl bg-violet-500/15 flex items-center justify-center text-2xl">
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-semibold text-slate-200 truncate mb-0.5">{title}</h4>
          {target && (
            <p className="text-[12px] text-slate-500 font-medium">
              {current}/{target} completed
            </p>
          )}
        </div>
        <span className="text-xl font-bold bg-gradient-to-r from-violet-400 to-pink-400 bg-clip-text text-transparent">
          {progress}%
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-2 rounded-full bg-slate-200/10 overflow-hidden">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${selectedColor} transition-all duration-1000 shadow-lg`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </GlassCard>
  );
}
