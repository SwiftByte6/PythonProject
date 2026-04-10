"use client";

import GlassCard from "./GlassCard";

const members = [
  { name: "Aiko", color: "from-pink-500 to-pink-400", status: "online", role: "Designer" },
  { name: "Ryu", color: "from-violet-500 to-violet-400", status: "online", role: "Developer" },
  { name: "Mika", color: "from-blue-500 to-blue-400", status: "idle", role: "PM" },
  { name: "Sora", color: "from-teal-500 to-teal-400", status: "offline", role: "Analyst" },
  { name: "Kai", color: "from-amber-500 to-amber-400", status: "online", role: "DevOps" },
];

const statusColors = {
  online: "bg-emerald-500",
  idle: "bg-amber-500",
  offline: "bg-slate-500/50",
};

const statusTextColors = {
  online: "text-emerald-500",
  idle: "text-amber-500",
  offline: "text-slate-500",
};

export default function TeamCard() {
  return (
    <GlassCard className="p-[18px]">
      <div className="flex justify-between items-center mb-3.5">
        <h4 className="text-sm font-semibold text-slate-200">Team Members</h4>
        <span className="badge badge-purple text-[10px]">
          {members.filter((m) => m.status === "online").length} online
        </span>
      </div>

      <div className="flex flex-col gap-2.5">
        {members.map((m) => (
          <div
            key={m.name}
            className="flex items-center gap-3 p-2 rounded-xl hover:bg-violet-500/10 transition-colors cursor-pointer group"
          >
            {/* Avatar */}
            <div className="relative shrink-0">
              <div
                className={`w-9 h-9 rounded-xl bg-gradient-to-br ${m.color} flex items-center justify-center text-sm font-bold text-white shadow-md`}
              >
                {m.name[0]}
              </div>
              <span
                className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ${statusColors[m.status]} border-2 border-[#06071a]/90`}
              />
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-bold text-slate-200 truncate group-hover:text-white transition-colors">
                {m.name}
              </p>
              <p className="text-[11px] text-slate-500 font-medium">{m.role}</p>
            </div>

            <span className={`text-[11px] font-bold capitalize ${statusTextColors[m.status]}`}>
              {m.status}
            </span>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
