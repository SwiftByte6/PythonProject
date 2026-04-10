"use client";

import Link from "next/link";
import { useState, useEffect } from "react";

export default function GetStartedPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  return (
    <div className="relative h-screen w-full flex items-center justify-center overflow-hidden font-sans">
      {/* Anime background */}
      <div className="anime-bg" />

      {/* Floating orbs */}
      <div className="fixed top-[8%] left-[12%] w-80 h-80 rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.18)_0%,transparent_70%)] blur-[40px] animate-float" />
      <div className="fixed bottom-[12%] right-[8%] w-72 h-72 rounded-full bg-[radial-gradient(circle,rgba(236,72,153,0.15)_0%,transparent_70%)] blur-[40px] animate-float delay-1000" />
      <div className="fixed top-[40%] right-[18%] w-50 h-50 rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.12)_0%,transparent_70%)] blur-[30px] animate-float delay-2000" />

      {/* Main card */}
      <div
        className={`relative z-10 glass rounded-3xl p-10 max-w-lg w-[90%] text-center transition-all duration-700 ${
          mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
        }`}
      >
        {/* Logo mark */}
        <div className="flex justify-center mb-6">
          <div className="w-18 h-18 rounded-2xl bg-gradient-to-br from-[#7c3aed] to-[#db2777] flex items-center justify-center text-3xl shadow-[0_0_30px_rgba(124,58,237,0.6)] animate-float">
            ✦
          </div>
        </div>

        <h1 className="gradient-text text-5xl font-extrabold mb-3 tracking-tight">
          Life OS
        </h1>
        <p className="text-sm font-bold tracking-[0.2em] uppercase mb-4 text-[#8b5cf6]">
          Your Personal Command Center
        </p>
        <p className="text-slate-400 leading-relaxed mb-8 text-base">
          An anime-inspired dashboard to track your tasks, goals, habits, and
          growth — all in one stunning glassmorphic experience.
        </p>

        {/* Feature pills */}
        <div className="flex gap-2 justify-center flex-wrap mb-9">
          {["📋 Tasks", "🎯 Goals", "📅 Calendar", "👥 Collab", "📊 Progress"].map((f) => (
            <span key={f} className="badge badge-purple text-xs">{f}</span>
          ))}
        </div>

        {/* CTA */}
        <div className="flex gap-3 justify-center">
          <Link href="/login" id="get-started-btn" className="btn-primary no-underline text-sm px-8 py-3 rounded-xl font-semibold">
            Get Started →
          </Link>
          <Link href="/login" id="login-btn" className="btn-ghost no-underline text-sm px-8 py-3 rounded-xl font-semibold border border-[#8b5cf6]/20">
            Sign In
          </Link>
        </div>

        <p className="text-slate-500 text-xs mt-6 opacity-60">
          No account required for demo • Frontend only
        </p>
      </div>

      {/* Decorative grid lines */}
      <div className="fixed inset-0 z-1 pointer-events-none bg-[linear-gradient(rgba(139,92,246,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(139,92,246,0.04)_1px,transparent_1px)] bg-[length:60px_60px]" />
    </div>
  );
}
