'use client'
import React, { useRef, useEffect, useState } from "react";

export default function SolarSystem() {
  const canvasRef = useRef(null);
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(0.01);
  const [zoom, setZoom] = useState(1);

  const earthMoon = useRef({ angle: 0 });

  const planets = useRef([
    { name: "Mercury", r: 50, size: 4, color: "#aaa", angle: 0, speed: 0.04 },
    { name: "Venus", r: 80, size: 6, color: "#f5a623", angle: 0, speed: 0.03 },
    { name: "Earth", r: 120, size: 7, color: "#4fc3f7", angle: 0, speed: 0.02 },
    { name: "Mars", r: 170, size: 5, color: "#ff4d4d", angle: 0, speed: 0.018 }
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let animationFrame;

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const cx = canvas.width / 2;
      const cy = canvas.height / 2;

      // stars
      for (let i = 0; i < 60; i++) {
        ctx.fillStyle = "white";
        ctx.fillRect(
          Math.random() * canvas.width,
          Math.random() * canvas.height,
          1,
          1
        );
      }

      // sun
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.fillStyle = "yellow";
      ctx.shadowBlur = 25;
      ctx.shadowColor = "yellow";
      ctx.fill();
      ctx.shadowBlur = 0;

      planets.current.forEach((p) => {
        if (running) p.angle += p.speed + speed;

        const x = cx + (p.r * zoom) * Math.cos(p.angle);
        const y = cy + (p.r * zoom) * Math.sin(p.angle);

        // orbit
        ctx.beginPath();
        ctx.arc(cx, cy, p.r * zoom, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255,255,255,0.15)";
        ctx.stroke();

        // planet
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();

        // label
        ctx.fillStyle = "white";
        ctx.font = "10px Arial";
        ctx.fillText(p.name, x + 8, y);

        // moon for earth
        if (p.name === "Earth") {
          if (running) earthMoon.current.angle += 0.05;

          const mx = x + 15 * Math.cos(earthMoon.current.angle);
          const my = y + 15 * Math.sin(earthMoon.current.angle);

          ctx.beginPath();
          ctx.arc(mx, my, 2, 0, Math.PI * 2);
          ctx.fillStyle = "white";
          ctx.fill();
        }
      });

      animationFrame = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animationFrame);
  }, [running, speed, zoom]);

  return (
    <div className="flex flex-col items-center justify-center h-screen bg-black text-white">
      <h1 className="text-2xl mb-4">🌌 Advanced Solar System</h1>

      <canvas
        ref={canvasRef}
        width={600}
        height={600}
        className="rounded-full shadow-[0_0_40px_rgba(0,255,255,0.4)]"
      />

      <div className="mt-4 space-x-2">
        <button onClick={() => setRunning(!running)}>
          {running ? "Pause" : "Start"}
        </button>

        <button onClick={() => setSpeed(speed + 0.005)}>Speed +</button>
        <button onClick={() => setSpeed(Math.max(0, speed - 0.005))}>
          Speed -
        </button>

        <button onClick={() => setZoom(zoom + 0.1)}>Zoom +</button>
        <button onClick={() => setZoom(Math.max(0.5, zoom - 0.1))}>
          Zoom -
        </button>
      </div>
    </div>
  );
}