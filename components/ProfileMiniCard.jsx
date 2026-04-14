"use client";

import Image from "next/image";
import { FaFireFlameCurved } from "react-icons/fa6";
import { useStreak } from "@/lib/useStreak";

const DAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];

export default function ProfileMiniCard({ name, role, gender, imageSrc }) {
  const { currentStreak, longestStreak, weeklyActivity, totalCompletedToday, loading } = useStreak();

  const normalizedGender = String(gender || "").toLowerCase();
  const isGirl = ["girl", "girls", "female", "women"].includes(normalizedGender);
  const isBoy = ["boy", "boys", "male", "men"].includes(normalizedGender);
  const fallbackImage = isGirl ? "/FemaleProfile.png" : isBoy ? "/MaleProfile.png" : null;
  const avatarSrc = imageSrc || fallbackImage;

  // While loading, show animated placeholders
  const displayStreak = loading ? "—" : (currentStreak ?? 0);
  const displayBest = loading ? "—" : (longestStreak ?? 0);
  const week = weeklyActivity ?? Array(7).fill(false);

  return (
    <article className="relative overflow-hidden rounded-[28px] border border-white/30 bg-[#f8f7ff]/90 p-5 text-[#2d2759] backdrop-blur-xl shadow-xl">
      <div className="flex flex-col items-center">

        {/* Avatar */}
        <div className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full blur opacity-25 group-hover:opacity-40 transition duration-500" />
          <div className="relative grid h-24 w-24 place-items-center overflow-hidden rounded-full border-4 border-white shadow-inner sm:h-28 sm:w-28">
            {avatarSrc ? (
              <Image
                src={avatarSrc}
                width={112}
                height={112}
                alt={`${name || "Profile"} avatar`}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
            ) : (
              <div className="h-full w-full bg-gradient-to-br from-purple-100 to-indigo-100" />
            )}
          </div>
        </div>

        {/* Name & role */}
        <div className="mt-4 text-center">
          <div className="text-2xl font-black tracking-tight text-[#2d2759] sm:text-3xl leading-tight">
            {name || "User"}
          </div>
          <div className="mt-1 text-sm font-semibold uppercase tracking-widest text-[#7c75b1] opacity-80">
            {role || "Member"}
          </div>
        </div>

        <div className="mt-6 w-full space-y-3">

          {/* Current streak */}
          <div className="flex items-center gap-4 rounded-2xl bg-white/60 p-3.5 shadow-sm border border-white/40">
            <div className="p-2.5 rounded-xl bg-orange-100/50">
              <FaFireFlameCurved
                className={`h-7 w-7 drop-shadow-sm transition-colors duration-300 ${
                  !loading && currentStreak > 0 ? "text-[#ff6b5d]" : "text-gray-300"
                }`}
              />
            </div>
            <div>
              <div className="flex items-baseline gap-1">
                {loading ? (
                  <span className="h-8 w-10 animate-pulse rounded bg-gray-200 inline-block" />
                ) : (
                  <span className="text-3xl font-black text-[#2d2759]">{displayStreak}</span>
                )}
                <span className="text-sm font-bold text-[#7c75b1]">day streak</span>
              </div>
              <div className="text-[11px] font-bold uppercase tracking-tight text-[#9f9f9f]">
                Current Streak
              </div>
            </div>
          </div>

          {/* Personal best + today */}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-white/40 border border-white/20 p-3 text-center">
              <div className="text-xl font-black text-[#2d2759]">
                {loading ? (
                  <span className="h-6 w-8 animate-pulse rounded bg-gray-200 inline-block" />
                ) : displayBest}
              </div>
              <div className="text-[10px] font-bold uppercase tracking-tight text-[#9f9f9f] mt-0.5">
                Best Streak
              </div>
            </div>
            <div className="rounded-2xl bg-white/40 border border-white/20 p-3 text-center">
              <div className="text-xl font-black text-[#2d2759]">
                {loading ? (
                  <span className="h-6 w-8 animate-pulse rounded bg-gray-200 inline-block" />
                ) : totalCompletedToday}
              </div>
              <div className="text-[10px] font-bold uppercase tracking-tight text-[#9f9f9f] mt-0.5">
                Done Today
              </div>
            </div>
          </div>

          {/* Weekly activity */}
          <div className="rounded-2xl bg-white/40 p-3 border border-white/20">
            <div className="flex justify-between items-center mb-3 px-1">
              <span className="text-[11px] font-black uppercase tracking-wider text-[#7c75b1]">
                Weekly Progress
              </span>
              {!loading && (
                <span className="text-[10px] font-bold text-[#b1b1b1]">
                  {week.filter(Boolean).length}/7
                </span>
              )}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {DAY_LABELS.map((label, index) => (
                <div key={index} className="flex flex-col items-center gap-1.5">
                  <div
                    className={`h-1.5 w-full rounded-full transition-all duration-500 ${
                      loading
                        ? "bg-gray-200 animate-pulse"
                        : week[index]
                        ? "bg-green-400 shadow-[0_0_8px_rgba(74,222,128,0.4)]"
                        : "bg-gray-200"
                    }`}
                  />
                  <span className="text-[10px] font-bold text-[#b1b1b1]">{label}</span>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </article>
  );
}
