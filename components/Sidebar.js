"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FiBookOpen,
  FiCalendar,
  FiCheckSquare,
  FiCompass,
  FiGrid,
  FiMessageCircle,
  FiSettings,
  FiTarget,
  FiUser,
  FiZap,
  FiImage,
} from "react-icons/fi";
import { useUserIdentity } from "@/lib/useUserIdentity";

const navItems = [
  { icon: FiGrid, label: "Home", href: "/dashboard" },
  { icon: FiCalendar, label: "Today", href: "/dashboard/today" },
  { icon: FiCheckSquare, label: "Tasks", href: "/dashboard/tasks" },
  { icon: FiTarget, label: "Goals", href: "/dashboard/goals" },
  { icon: FiBookOpen, label: "My Journal", href: "/dashboard/journal" },
  { icon: FiCompass, label: "Life Context", href: "/dashboard/life-context" },
  { icon: FiMessageCircle, label: "Kia", href: "/dashboard/companion" },
  { icon: FiImage, label: "Canvas", href: "/dashboard/canvas" },
  { icon: FiUser, label: "Profile", href: "/dashboard/profile" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const user = useUserIdentity();

  const normalizedGender = String(user?.gender || "female").toLowerCase();
  const isBoy = ["boy", "boys", "male", "men"].includes(normalizedGender);
  const isGirl = !isBoy;

  const activeColorVar = isGirl
    ? "var(--gender-color-girls)"
    : "var(--gender-color-boys)";

  const activeColorRgbVar = isGirl
    ? "var(--gender-color-girls-rgb)"
    : "var(--gender-color-boys-rgb)";

  return (
    <aside
      className="fixed z-50 flex flex-col items-center gap-3 rounded-none border-2 border-black px-3 py-4 bg-white shadow-[6px_6px_0px_#000]"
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
        className="mb-1 flex h-10 w-10 items-center justify-center border-2 border-black text-black bg-[#f5d34e] shrink-0"
      >
        <FiZap className="h-5 w-5" />
      </div>

      {/* Navigation */}
      <div className="flex flex-col gap-1.5 mt-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <div key={item.href} className="group relative">
              <Link
                href={item.href}
                className={`
                relative flex items-center justify-center
                w-10 h-10 border-2 border-black
                transition-all duration-300
                text-black/70

                hover:text-black
                hover:scale-105
                hover:bg-[#e8eef9]

                ${
                  isActive
                    ? "text-black scale-105 shadow-[3px_3px_0px_#000]"
                    : ""
                }
              `}
                style={
                  isActive
                    ? {
                        background: "#f5d34e",
                      }
                    : {}
                }
              >
                <Icon className="h-5 w-5" />

                {/* Active pill */}
                {isActive && (
                  <div
                    className="absolute -right-3 h-6 w-1"
                    style={{
                      background: "#111111",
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
                border-2 border-black
                text-xs
                font-medium
                bg-white
                text-black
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
          className="flex h-10 w-10 items-center justify-center border-2 border-black 
          text-black/70
          transition-all
          hover:text-black
          hover:scale-105
          hover:bg-[#e8eef9]"
        >
          <FiSettings className="h-4.5 w-4.5" />
        </div>

        <span
          className="
          absolute left-[calc(100%+12px)]
          bottom-0
          whitespace-nowrap
          px-2.5 py-1
          border-2 border-black
          text-xs
          font-medium
          bg-white
          text-black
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