"use client";

import React, { useId, useMemo } from "react";

function isCompleted(todo) {
  const value = todo?.completed;
  if (value === true || value === 1) return true;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized === "true" || normalized === "1" || normalized === "completed";
  }
  return false;
}

function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function ProductivityChart({ todos = [] }) {
  const gradientId = useId();
  const lineGradientId = useId();

  const series = useMemo(() => {
    const today = new Date();
    const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    const days = Array.from({ length: 7 }, (_, index) => {
      const day = new Date(end);
      day.setDate(end.getDate() - (6 - index));
      return {
        key: dateKey(day),
        label: day.toLocaleDateString(undefined, { weekday: "short" }).toUpperCase(),
        value: 0,
      };
    });

    const indexByKey = new Map(days.map((day, idx) => [day.key, idx]));

    todos
      .filter((todo) => isCompleted(todo))
      .forEach((todo) => {
        const rawDate = todo.completed_at || todo.updated_at || todo.created_at;
        if (!rawDate) return;
        const parsed = new Date(rawDate);
        if (Number.isNaN(parsed.getTime())) return;

        const key = dateKey(parsed);
        const idx = indexByKey.get(key);
        if (idx == null) return;

        days[idx].value += 1;
      });

    return days;
  }, [todos]);

  const data = series.map((item) => item.value);
  const days = series.map((item) => item.label);
  const width = 420;
  const height = 120;
  const padding = 20;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;
  
  const maxVal = Math.max(...data, 5) * 1.2;
  const points = data.map((val, i) => {
    const x = padding + (i * chartWidth) / (data.length - 1);
    const y = height - padding - (val * chartHeight) / maxVal;
    return { x, y };
  });

  const pathD = `M ${points[0].x} ${points[0].y} ` + 
    points.slice(1).map(p => `L ${p.x} ${p.y}`).join(" ");

  const areaD = `${pathD} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`;

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-lg font-bold text-black/90">Productivity</h4>
        <span className="text-[10px] font-medium text-black/60 uppercase tracking-wider">Tasks completed this week</span>
      </div>
      
      <div className="relative group">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8d6ac9" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#8d6ac9" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={lineGradientId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#a88beb" />
              <stop offset="100%" stopColor="#7d5dcc" />
            </linearGradient>
          </defs>
          
          {[0, 0.25, 0.5, 0.75, 1].map((p, i) => (
            <line 
              key={i} 
              x1={padding} 
              y1={padding + p * chartHeight} 
              x2={width - padding} 
              y2={padding + p * chartHeight} 
              stroke="#111111" 
              strokeOpacity="0.12" 
              strokeWidth="1" 
            />
          ))}

          <path d={areaD} fill={`url(#${gradientId})`} className="transition-all duration-700 ease-in-out" />
          
          <path 
            d={pathD} 
            fill="none" 
            stroke={`url(#${lineGradientId})`} 
            strokeWidth="3.5" 
            strokeLinecap="round" 
            strokeLinejoin="round"
            className="drop-shadow-[0_4px_8px_rgba(125,93,204,0.3)]"
          />
          
          {points.map((p, i) => (
            <g key={i} className="cursor-pointer group/dot">
              <circle 
                cx={p.x} 
                cy={p.y} 
                r="4.5" 
                fill="#ffffff" 
                className="transition-transform duration-300 group-hover/dot:scale-125"
              />
              <circle 
                cx={p.x} 
                cy={p.y} 
                r="2.5" 
                fill="#7d5dcc" 
              />
            </g>
          ))}
        </svg>
        
        <div className="flex justify-between mt-1 px-4">
          {days.map((day, i) => (
            <span key={i} className="text-[9px] font-bold text-black/50 uppercase">{day}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
