"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FiCalendar,
  FiCheckSquare,
  FiGrid,
  FiSettings,
  FiTarget,
  FiUser,
  FiUsers,
  FiZap,
} from "react-icons/fi";
import { useUserIdentity } from "@/lib/useUserIdentity";

const navItems = [
  { icon: FiGrid, label: "Home", href: "/dashboard" },
  { icon: FiCalendar, label: "Today", href: "/dashboard/today" },
  { icon: FiCheckSquare, label: "Tasks", href: "/dashboard/tasks" },
  { icon: FiTarget, label: "Goals", href: "/dashboard/goals" },
  { icon: FiUsers, label: "Collab", href: "/dashboard/collab" },
  { icon: FiUser, label: "Profile", href: "/dashboard/profile" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const user = useUserIdentity();

  const normalizedGender = String(user?.gender || "").toLowerCase();
  const isGirl = ["girl", "girls", "female", "women"].includes(normalizedGender);

  const activeColorVar = isGirl
    ? "var(--gender-color-girls)"
    : "var(--gender-color-boys)";

  const activeColorRgbVar = isGirl
    ? "var(--gender-color-girls-rgb)"
    : "var(--gender-color-boys-rgb)";

  return (
    <aside
      className="fixed z-50 flex flex-col items-center gap-3 
      rounded-[28px] px-3 py-4
      
      bg-white/10
      border border-white/20
      shadow-[0_20px_60px_rgba(0,0,0,0.25)]"
      style={{
        "--sidebar-active-color": activeColorVar,
        "--sidebar-active-color-rgb": activeColorRgbVar,
        left: "var(--dashboard-edge)",
        top: "var(--dashboard-edge)",
        bottom: "var(--dashboard-edge)",
        width: "72px",
      }}
    >
      {/* Logo */}
      <div
        className="mb-3 flex h-11 w-11 items-center justify-center 
        rounded-2xl text-white
        shadow-[0_0_25px_rgb(var(--sidebar-active-color-rgb)/0.6)]"
        style={{ backgroundColor: "var(--sidebar-active-color)" }}
      >
        <FiZap className="h-5 w-5" />
      </div>

      {/* Navigation */}
      <div className="flex flex-col gap-2 mt-[60%]">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <div key={item.href} className="group relative">
              <Link
                href={item.href}
                className={`
                relative flex items-center justify-center
                w-11 h-11 rounded-2xl
                transition-all duration-300
                text-slate-400

                hover:text-white
                hover:scale-110
                hover:bg-white/10

                ${
                  isActive
                    ? "text-white scale-110 shadow-lg"
                    : ""
                }
              `}
                style={
                  isActive
                    ? {
                        background:
                          "rgb(var(--sidebar-active-color-rgb)/0.9)",
                        boxShadow:
                          "0 0 20px rgb(var(--sidebar-active-color-rgb)/0.4)",
                      }
                    : {}
                }
              >
                <Icon className="h-5 w-5" />

                {/* Active pill */}
                {isActive && (
                  <div
                    className="absolute -right-3 h-6 w-1 rounded-full"
                    style={{
                      background: "var(--sidebar-active-color)",
                    }}
                  />
                )}
              </Link>

              {/* Tooltip */}
              <span
                className="
                absolute left-[calc(100%+12px)]
                top-1/2 -translate-y-1/2
                whitespace-nowrap
                px-2.5 py-1
                rounded-lg
                text-xs
                font-medium
                bg-black/80
                text-white
                opacity-0
                transition-all
                group-hover:opacity-100
                pointer-events-none
                "
              >
                {item.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Settings */}
      <div className="group relative">
        <div
          className="flex h-10 w-10 items-center justify-center 
          rounded-xl 
          text-slate-400
          transition-all
          hover:text-white
          hover:scale-110
          hover:bg-white/10"
        >
          <FiSettings className="h-4.5 w-4.5" />
        </div>

        <span
          className="
          absolute left-[calc(100%+12px)]
          bottom-0
          whitespace-nowrap
          px-2.5 py-1
          rounded-lg
          text-xs
          font-medium
          bg-black/80
          text-white
          opacity-0
          transition-all
          group-hover:opacity-100
          pointer-events-none
          "
        >
          Settings
        </span>
      </div>
    </aside>
  );
}