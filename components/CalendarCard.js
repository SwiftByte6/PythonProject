"use client";

import { useState } from "react";
import GlassCard from "./GlassCard";

const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export default function CalendarCard() {
  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());

  const firstDay = new Date(currentYear, currentMonth, 1).getDay();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const monthName = new Date(currentYear, currentMonth).toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const activityDays = [3, 5, 7, 8, 12, 14, 15, 18, 20, 22, 25, 27];

  const prevMonth = () => {
    if (currentMonth === 0) { setCurrentMonth(11); setCurrentYear(currentYear - 1); }
    else setCurrentMonth(currentMonth - 1);
  };
  const nextMonth = () => {
    if (currentMonth === 11) { setCurrentMonth(0); setCurrentYear(currentYear + 1); }
    else setCurrentMonth(currentMonth + 1);
  };

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const isToday = (d) => d === today.getDate() && currentMonth === today.getMonth() && currentYear === today.getFullYear();

  return (
    <GlassCard className="p-[18px]">
      {/* Header */}
      <div className="flex justify-between items-center mb-3.5">
        <h4 className="text-sm font-semibold text-slate-200">{monthName}</h4>
        <div className="flex gap-1.5">
          <button onClick={prevMonth} className="bg-violet-500/10 border border-violet-500/20 rounded-lg w-7 h-7 text-violet-300 hover:bg-violet-500/20 transition-all cursor-pointer text-xs flex items-center justify-center">‹</button>
          <button onClick={nextMonth} className="bg-violet-500/10 border border-violet-500/20 rounded-lg w-7 h-7 text-violet-300 hover:bg-violet-500/20 transition-all cursor-pointer text-xs flex items-center justify-center">›</button>
        </div>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 gap-1 mb-1.5">
        {DAYS.map((d) => (
          <div key={d} className="text-[10px] font-bold text-slate-500 text-center py-1 uppercase transition-opacity">
            {d}
          </div>
        ))}
      </div>

      {/* Calendar cells */}
      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, i) => (
          <div
            key={i}
            className={`
              w-full aspect-square rounded-lg flex items-center justify-center text-xs transition-all duration-300
              ${day ? "cursor-pointer" : "pointer-events-none"}
              ${isToday(day) ? "bg-gradient-to-br from-[#7c3aed] to-[#db2777] text-white font-bold shadow-[0_0_12px_rgba(124,58,237,0.5)]" : 
                activityDays.includes(day) ? "bg-violet-500/15 text-slate-200" : "text-slate-400 hover:bg-white/5"}
            `}
          >
            {day || ""}
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
