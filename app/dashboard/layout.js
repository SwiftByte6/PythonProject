"use client";

import Sidebar from "@/components/Sidebar";
import HiyoriCompanion from "@/components/companion/HiyoriCompanion";

export default function DashboardLayout({ children }) {
  return (
    <div
      className="relative isolate min-h-screen w-full overflow-x-hidden bg-[#f7f3df]"
      style={{
        "--dashboard-edge": "1rem",
        "--dashboard-shell-gap": "1rem",
        "--dashboard-sidebar-width": "4.5rem",
        "--dashboard-header-height": "3.75rem",
      }}
    >
      {/* Paper grain */}
      <div className="pointer-events-none fixed inset-0 z-0 opacity-30 bg-[radial-gradient(circle_at_15%_10%,rgba(245,211,78,0.20),transparent_30%),radial-gradient(circle_at_80%_25%,rgba(185,220,255,0.20),transparent_28%),radial-gradient(circle_at_30%_85%,rgba(159,211,178,0.18),transparent_30%)]" />

      {/* Sidebar */}
      <Sidebar />

      {/* Main content area */}
      <main
        className="relative z-10 min-w-0 pr-3 sm:pr-5 pb-10"
        style={{
          marginLeft: "calc(var(--dashboard-sidebar-width) + 2rem)",
          minHeight: "calc(100vh - 2rem)",
        }}
      >
        {children}
      </main>

      {/* Hiyori AI Companion */}
      <HiyoriCompanion />
    </div>
  );
}
