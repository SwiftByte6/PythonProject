"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { icon: "🏠", label: "Today", href: "/dashboard/today" },
  { icon: "📋", label: "Tasks", href: "/dashboard/tasks" },
  { icon: "🎯", label: "Goals", href: "/dashboard/goals" },
  { icon: "👥", label: "Collab", href: "/dashboard/collab" },
  { icon: "👤", label: "Profile", href: "/dashboard/profile" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      className="glass fixed z-50 flex flex-col items-center justify-between rounded-[22px] px-2.5 py-5"
      style={{
        left: "var(--dashboard-edge)",
        top: "var(--dashboard-edge)",
        bottom: "var(--dashboard-edge)",
        width: "var(--dashboard-sidebar-width)",
      }}
    >
      {/* Logo */}
      <div className="w-11 h-11 rounded-2xl bg-linear-to-br from-[#7c3aed] to-[#db2777] flex items-center justify-center text-lg mb-4 shadow-[0_0_20px_rgba(124,58,237,0.5)]">
        ✦
      </div>

      {/* Nav items */}
      {navItems.map((item) => {
        const isActive = pathname === item.href || (item.href === "/dashboard/today" && pathname === "/dashboard");
        return (
          <div key={item.href} className="group relative">
            <Link
              href={item.href}
              className={`
                flex items-center justify-center w-13 h-13 rounded-2xl text-slate-400 transition-all duration-300
                hover:text-violet-300 hover:bg-violet-500/10
                ${isActive ? "text-violet-500 bg-violet-500/20 shadow-[0_0_18px_rgba(139,92,246,0.3)]" : ""}
                relative
              `}
              id={`nav-${item.label.toLowerCase()}`}
            >
              <span className="text-xl">{item.icon}</span>
              {isActive && (
                <div className="absolute -right-3 top-1/2 -translate-y-1/2 w-1 h-7 bg-linear-to-b from-violet-500 to-pink-500 rounded-full" />
              )}
            </Link>
            <span className="absolute left-[calc(100%+14px)] top-1/2 -translate-y-1/2 bg-[#0f1432]/95 border border-violet-500/30 text-slate-200 text-[12px] font-medium py-1 px-2.5 rounded-lg whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-100">
              {item.label}
            </span>
          </div>
        );
      })}

      {/* Bottom section */}
      <div className="group relative">
        <div className="w-9 h-9 rounded-xl bg-violet-500/10 flex items-center justify-center text-sm cursor-pointer text-slate-400 hover:text-slate-200 transition-all">
          ⚙️
        </div>
        <span className="absolute left-[calc(100%+14px)] top-1/2 -translate-y-1/2 bg-[#0f1432]/95 border border-violet-500/30 text-slate-200 text-[12px] font-medium py-1 px-2.5 rounded-lg whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-100">
          Settings
        </span>
      </div>
    </aside>
  );
}
