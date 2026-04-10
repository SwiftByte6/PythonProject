"use client";

export default function GlassCard({ children, className = "", hover = false, glow = "", onClick }) {
  const glowClasses = {
    purple: "shadow-[0_0_20px_rgba(139,92,246,0.5),0_0_60px_rgba(139,92,246,0.15)]",
    pink: "shadow-[0_0_20px_rgba(236,72,153,0.5),0_0_60px_rgba(236,72,153,0.15)]",
    blue: "shadow-[0_0_20px_rgba(56,189,248,0.4),0_0_60px_rgba(56,189,248,0.12)]",
    teal: "shadow-[0_0_20px_rgba(45,212,191,0.4)]",
  };

  return (
    <div
      onClick={onClick}
      className={`
        glass p-5 rounded-2xl transition-all duration-300
        ${hover ? "hover:bg-[#8b5cf6]/10 hover:border-[#8b5cf6]/40 hover:-translate-y-1" : ""}
        ${glow ? glowClasses[glow] : ""}
        ${className}
      `}
    >
      {children}
    </div>
  );
}
