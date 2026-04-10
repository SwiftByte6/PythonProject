"use client";

import { useState } from "react";

export default function Header() {
  const [search, setSearch] = useState("");
  const now = new Date();
  const greeting = now.getHours() < 12 ? "Good Morning" : now.getHours() < 17 ? "Good Afternoon" : "Good Evening";
  const dateStr = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  return (
    <header
      className="glass fixed z-40 flex items-center justify-between rounded-[18px] px-6"
      style={{
        left: "calc(var(--dashboard-edge) + var(--dashboard-sidebar-width) + var(--dashboard-shell-gap))",
        right: "var(--dashboard-edge)",
        top: "var(--dashboard-edge)",
        height: "var(--dashboard-header-height)",
      }}
    >
      {/* Left: greeting */}
      <div>
        <h2 className="text-base font-bold text-slate-200 leading-tight">
          {greeting}, <span className="gradient-text">Explorer</span> ✨
        </h2>
        <p className="text-[11px] text-slate-400 font-normal">{dateStr}</p>
      </div>

      {/* Center: search */}
      <div className="flex-1 max-w-[360px] mx-6">
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm opacity-40">
            🔍
          </span>
          <input
            id="header-search"
            type="text"
            className="w-full bg-[#0f1432]/60 border border-violet-500/20 rounded-xl text-slate-200 py-1.5 pl-9 pr-3 text-sm outline-none focus:border-violet-500/60 focus:ring-4 focus:ring-violet-500/10 transition-all placeholder:text-slate-200/30"
            placeholder="Search tasks, goals..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Right: icons */}
      <div className="flex items-center gap-3">
        {/* Notification */}
        <div className="relative w-9 h-9 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-base cursor-pointer hover:bg-violet-500/20 transition-all">
          🔔
          <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-pink-500 shadow-[0_0_8px_rgba(236,72,153,0.6)]" />
        </div>

        {/* Avatar */}
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-pink-500 flex items-center justify-center text-[15px] font-bold cursor-pointer shadow-[0_0_15px_rgba(139,92,246,0.4)]">
          E
        </div>
      </div>
    </header>
  );
}
