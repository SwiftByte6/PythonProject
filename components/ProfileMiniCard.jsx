"use client";

import Image from "next/image";
import { FaFireFlameCurved } from "react-icons/fa6";

export default function ProfileMiniCard({ name, role, description, gender, imageSrc, streak = "12 days" }) {
  const normalizedGender = String(gender || "").toLowerCase();
  const isGirl = ["girl", "girls", "female", "women"].includes(normalizedGender);
  const isBoy = ["boy", "boys", "male", "men"].includes(normalizedGender);
  const fallbackImage = isGirl ? "/FemaleProfile.png" : isBoy ? "/MaleProfile.png" : null;
  const avatarSrc = imageSrc || fallbackImage;
  const streakValue = (String(streak).match(/\d+/)?.[0] || "19");

  const week = [
    { day: "M", done: true },
    { day: "T", done: true },
    { day: "W", done: true },
    { day: "T", done: false },
    { day: "F", done: true },
    { day: "S", done: false },
    { day: "S", done: true },
  ];

  return (
    <article className="relative overflow-hidden rounded-[28px] border border-white/30 bg-[#f8f7ff]/90 p-5 text-[#2d2759] backdrop-blur-xl shadow-xl">
      <div className="flex flex-col items-center">
        <div className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full blur opacity-25 group-hover:opacity-40 transition duration-500"></div>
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

        <div className="mt-4 text-center">
          <div className="text-2xl font-black tracking-tight text-[#2d2759] sm:text-3xl leading-tight">{name || "Rimsha Khan"}</div>
          <div className="mt-1 text-sm font-semibold uppercase tracking-widest text-[#7c75b1] opacity-80">{role || "UI/UX Designer"}</div>
        </div>

        <div className="mt-6 w-full space-y-4">
          <div className="flex items-center gap-4 rounded-2xl bg-white/60 p-3.5 shadow-sm border border-white/40">
            <div className="p-2.5 rounded-xl bg-orange-100/50">
              <FaFireFlameCurved className="h-7 w-7 text-[#ff6b5d] drop-shadow-sm" />
            </div>
            <div>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-black text-[#2d2759]">{streakValue}</span>
                <span className="text-sm font-bold text-[#7c75b1]">days</span>
              </div>
              <div className="text-[11px] font-bold uppercase tracking-tight text-[#9f9f9f]">Personal Best Streak</div>
            </div>
          </div>

          <div className="rounded-2xl bg-white/40 p-3 border border-white/20">
            <div className="flex justify-between items-center mb-3 px-1">
              <span className="text-[11px] font-black uppercase tracking-wider text-[#7c75b1]">Weekly Progress</span>
            </div>
            <div className="grid grid-cols-7 gap-1">
              {week.map((item, index) => (
                <div key={`${item.day}-${index}`} className="flex flex-col items-center gap-1.5">
                   <div className={`h-1.5 w-full rounded-full ${item.done ? "bg-green-400 shadow-[0_0_8px_rgba(74,222,128,0.4)]" : "bg-gray-200"}`} />
                  <span className="text-[10px] font-bold text-[#b1b1b1]">{item.day}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
