"use client";

import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";

export default function DashboardLayout({ children }) {
  return (
    <div
      className="relative isolate h-screen w-full overflow-hidden bg-[#06071a]"
      style={{
        "--dashboard-edge": "1rem",
        "--dashboard-shell-gap": "1rem",
        "--dashboard-sidebar-width": "4.5rem",
        "--dashboard-header-height": "3.75rem",
      }}
    >
      {/* Anime background */}
      <div className="anime-bg" />

      {/* Grid overlay */}
      <div className="pointer-events-none fixed inset-0 z-[1] bg-[linear-gradient(rgba(139,92,246,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(139,92,246,0.03)_1px,transparent_1px)] bg-[length:60px_60px]" />

      {/* Sidebar */}
      <Sidebar />

      {/* Header */}
      <Header />

      {/* Main content area */}
      <main
        className="relative z-10 min-w-0 overflow-y-auto overflow-x-hidden pb-6 pr-1 custom-scrollbar"
        style={{
          marginLeft: "calc(var(--dashboard-edge) + var(--dashboard-sidebar-width) + var(--dashboard-shell-gap))",
          marginRight: "var(--dashboard-edge)",
          marginTop: "calc(var(--dashboard-edge) + var(--dashboard-header-height) + var(--dashboard-edge))",
          height: "calc(100vh - (var(--dashboard-edge) * 3) - var(--dashboard-header-height))",
        }}
      >
        {children}
      </main>
    </div>
  );
}
