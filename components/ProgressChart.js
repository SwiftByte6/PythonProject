"use client";

import { useEffect, useRef } from "react";
import GlassCard from "./GlassCard";

const weekData = [
  { day: "Mon", tasks: 5 },
  { day: "Tue", tasks: 8 },
  { day: "Wed", tasks: 3 },
  { day: "Thu", tasks: 10 },
  { day: "Fri", tasks: 7 },
  { day: "Sat", tasks: 4 },
  { day: "Sun", tasks: 6 },
];

const maxTasks = Math.max(...weekData.map((d) => d.tasks));

export default function ProgressChart({ title = "Tasks Completed" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;
    const padding = { top: 10, right: 10, bottom: 28, left: 10 };
    const chartW = w - padding.left - padding.right;
    const chartH = h - padding.top - padding.bottom;

    ctx.clearRect(0, 0, w, h);

    // Grid lines
    for (let i = 0; i <= 4; i++) {
      const y = padding.top + (chartH / 4) * i;
      ctx.beginPath();
      ctx.strokeStyle = "rgba(139,92,246,0.08)";
      ctx.lineWidth = 1;
      ctx.moveTo(padding.left, y);
      ctx.lineTo(w - padding.right, y);
      ctx.stroke();
    }

    // Points
    const points = weekData.map((d, i) => ({
      x: padding.left + (chartW / (weekData.length - 1)) * i,
      y: padding.top + chartH - (d.tasks / maxTasks) * chartH,
    }));

    // Fill gradient
    const grad = ctx.createLinearGradient(0, padding.top, 0, h - padding.bottom);
    grad.addColorStop(0, "rgba(139,92,246,0.25)");
    grad.addColorStop(1, "rgba(139,92,246,0)");

    ctx.beginPath();
    ctx.moveTo(points[0].x, h - padding.bottom);
    points.forEach((p, i) => {
      if (i === 0) ctx.lineTo(p.x, p.y);
      else {
        const prev = points[i - 1];
        const cpx = (prev.x + p.x) / 2;
        ctx.bezierCurveTo(cpx, prev.y, cpx, p.y, p.x, p.y);
      }
    });
    ctx.lineTo(points[points.length - 1].x, h - padding.bottom);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Line
    const lineGrad = ctx.createLinearGradient(0, 0, w, 0);
    lineGrad.addColorStop(0, "#7c3aed");
    lineGrad.addColorStop(0.5, "#ec4899");
    lineGrad.addColorStop(1, "#38bdf8");

    ctx.beginPath();
    points.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else {
        const prev = points[i - 1];
        const cpx = (prev.x + p.x) / 2;
        ctx.bezierCurveTo(cpx, prev.y, cpx, p.y, p.x, p.y);
      }
    });
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Dots
    points.forEach((p) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#8b5cf6";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
      ctx.fillStyle = "#fff";
      ctx.fill();
    });

    // Day labels
    ctx.fillStyle = "rgba(226,232,240,0.4)";
    ctx.font = "bold 11px Outfit, sans-serif";
    ctx.textAlign = "center";
    weekData.forEach((d, i) => {
      const x = padding.left + (chartW / (weekData.length - 1)) * i;
      ctx.fillText(d.day, x, h - 6);
    });
  }, []);

  return (
    <GlassCard className="p-[18px]">
      <div className="flex justify-between items-center mb-3">
        <h4 className="text-sm font-semibold text-slate-200">{title}</h4>
        <span className="badge badge-purple text-[10px]">This Week</span>
      </div>
      <canvas
        ref={canvasRef}
        className="w-full h-40 block"
      />
    </GlassCard>
  );
}
