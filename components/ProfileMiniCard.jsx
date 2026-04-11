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
    <article className="overflow-hidden rounded-[20px] border border-white/30 bg-[#ebe8f3]/95 p-4 text-[#2d2759] backdrop-blur-md">
      <div className="flex flex-col items-center text-center">
        <div className="grid h-28 w-28 place-items-center overflow-hidden rounded-full">
          {avatarSrc ? (
            <Image
              src={avatarSrc}
              width={112}
              height={112}
              alt={`${name || "Profile"} avatar`}
              className="h-full w-full rounded-full object-cover"
            />
          ) : (
            <div className="h-full w-full rounded-full bg-white/30" />
          )}
        </div>

        <div className="mt-3">
          <div className="text-2xl font-black leading-none text-[#2d2759]">{name || "Rimsha Khan"}</div>
          <div className="mt-1 text-base font-medium text-[#4f4a71]">{role || "UI/UX Designer"}</div>
        </div>

        <div className="mt-4 w-full rounded-2xl bg-white/80 p-4 text-left shadow-[0_8px_25px_rgba(0,0,0,0.06)]">
          <div className="flex items-start gap-3">
            <FaFireFlameCurved className="h-9 w-9 text-[#ff6b5d]" />
            <div>
              <div className="text-4xl font-black leading-none text-black">{streakValue}</div>
              <div className="mt-1 text-sm text-[#9f9f9f]">day streak</div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1.5 text-center">
            {week.map((item, index) => (
              <div key={`${item.day}-${index}`} className="flex flex-col items-center gap-1.5">
                <span className={`grid h-6 w-6 place-items-center rounded-full text-[12px] font-bold ${item.done ? "bg-[#2dc764] text-white" : "bg-[#c7c7c7] text-transparent"}`}>
                  {item.done ? "✓" : "•"}
                </span>
                <span className="text-xs text-[#b1b1b1]">{item.day}</span>
              </div>
            ))}
          </div>
        </div>

        

      </div>
    </article>
  );
}
