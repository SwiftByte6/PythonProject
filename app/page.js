"use client";

import Link from "next/link";
import { useState, useEffect } from "react";

export default function GetStartedPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  return (
    <div className="relative h-screen w-full flex items-center justify-center overflow-hidden bg-[#f7f3df] px-4 text-black">
      <div className="pointer-events-none absolute left-6 top-8 h-36 w-36 border-2 border-black bg-[#f5d34e]" />
      <div className="pointer-events-none absolute right-8 top-16 h-28 w-28 border-2 border-black bg-[#ffd4d4]" />
      <div className="pointer-events-none absolute bottom-10 left-10 h-44 w-44 border-2 border-black bg-[#b9dcff]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(17,17,17,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(17,17,17,0.04)_1px,transparent_1px)] bg-size-[42px_42px]" />

      <div
        className={`relative z-10 w-full max-w-2xl border-2 border-black bg-white p-8 text-center shadow-[10px_10px_0px_#000] transition-all duration-700 sm:p-10 ${
          mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
        }`}
      >
        <div className="flex justify-center mb-6">
          <div className="h-16 w-16 border-2 border-black bg-[#f5d34e] flex items-center justify-center text-3xl font-black shadow-[4px_4px_0px_#000]">
            AI
          </div>
        </div>

        <h1 className="text-5xl font-black mb-2 tracking-tight uppercase">
          Productivity Intelligence
        </h1>
        <p className="text-[11px] font-black tracking-[0.2em] uppercase mb-4 text-black/65">
          Intelligent Productivity Management System
        </p>
        <p className="mx-auto max-w-xl leading-relaxed mb-8 text-sm font-semibold text-black/75">
          Plan, execute, and improve with task analytics, behavioral tracking, and progress intelligence designed to help teams and individuals perform consistently.
        </p>

        <div className="flex gap-2 justify-center flex-wrap mb-9">
          {["Task Analytics", "Behavior Tracking", "Goal Intelligence", "Collab Execution", "Performance Insights"].map((f) => (
            <span key={f} className="border-2 border-black bg-[#f7f3df] px-3 py-1 text-[10px] font-black uppercase tracking-widest">{f}</span>
          ))}
        </div>

        <div className="flex gap-3 justify-center">
          <Link href="/login" id="get-started-btn" className="no-underline text-xs px-7 py-3 border-2 border-black bg-[#9fd3b2] font-black uppercase tracking-widest hover:bg-emerald-300 transition-all">
            Launch Platform
          </Link>
          <Link href="/login" id="login-btn" className="no-underline text-xs px-7 py-3 border-2 border-black bg-[#b9dcff] font-black uppercase tracking-widest hover:bg-blue-300 transition-all">
            Sign In
          </Link>
        </div>

        <p className="text-black/55 text-xs mt-6 font-bold uppercase tracking-widest">
          Built for analytics-driven productivity and behavioral growth
        </p>
      </div>
    </div>
  );
}
