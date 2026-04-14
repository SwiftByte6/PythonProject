"use client";

import Sidebar from "@/components/Sidebar";

export default function DashboardLayout({ children }) {
  return (
    <div
      className="relative isolate min-h-screen w-full bg-[#f7f3df]"
      style={{
        "--dashboard-edge": "1rem",
        "--dashboard-shell-gap": "1rem",
        "--dashboard-sidebar-width": "4.5rem",
        "--dashboard-header-height": "3.75rem",
      }}
    >
      {/* Paper grain */}
      <div className="pointer-events-none fixed inset-0 z-1 opacity-30 bg-[radial-gradient(circle_at_15%_10%,rgba(245,211,78,0.20),transparent_30%),radial-gradient(circle_at_80%_25%,rgba(185,220,255,0.20),transparent_28%),radial-gradient(circle_at_30%_85%,rgba(159,211,178,0.18),transparent_30%)]" />

      {/* Sidebar */}
      <Sidebar />

      {/* Header
      <Header /> */}

      {/* Main content area */}
      <main
        className="relative z-10 min-w-0 pr-1 sm:pr-4 mb-10 pb-10"
        style={{
          marginLeft: "calc(var(--dashboard-sidebar-width) + 1.5rem)",
          minHeight: "calc(100vh - 2rem)",
        }}
      >
        {children}
      </main>
    </div>
  );
}
