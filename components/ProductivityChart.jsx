"use client";

import React from "react";

export default function ProductivityChart() {
  // Demo data for the week
  const data = [12, 19, 15, 25, 22, 30, 24]; // Tasks completed per day
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  
  // Calculate points for the SVG path
  const width = 420;
  const height = 120;
  const padding = 20;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;
  
  const maxVal = Math.max(...data) * 1.2;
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
        <h4 className="text-lg font-bold text-white/90">Productivity</h4>
        <span className="text-[10px] font-medium text-white/50 uppercase tracking-wider">Tasks completed this week</span>
      </div>
      
      <div className="relative group">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
          <defs>
            <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8d6ac9" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#8d6ac9" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#a88beb" />
              <stop offset="100%" stopColor="#7d5dcc" />
            </linearGradient>
          </defs>
          
          {/* Grid Lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((p, i) => (
            <line 
              key={i} 
              x1={padding} 
              y1={padding + p * chartHeight} 
              x2={width - padding} 
              y2={padding + p * chartHeight} 
              stroke="white" 
              strokeOpacity="0.05" 
              strokeWidth="1" 
            />
          ))}

          {/* Area Fill */}
          <path d={areaD} fill="url(#chartGradient)" className="transition-all duration-700 ease-in-out" />
          
          {/* Path Line */}
          <path 
            d={pathD} 
            fill="none" 
            stroke="url(#lineGradient)" 
            strokeWidth="3.5" 
            strokeLinecap="round" 
            strokeLinejoin="round"
            className="drop-shadow-[0_4px_8px_rgba(125,93,204,0.3)]"
          />
          
          {/* Data Points */}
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
            <span key={i} className="text-[9px] font-bold text-white/40 uppercase">{day}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
