"use client";

import Link from "next/link";

const GENDER_COLORS = {
  boys: "#547ACB",
  boy: "#547ACB",
  male: "#547ACB",
  men: "#547ACB",
  girls: "#E88FC7",
  girl: "#E88FC7",
  female: "#E88FC7",
  women: "#E88FC7",
};

const VARIANT_STYLES = {
  schedule: "rounded-xl px-5 py-2 text-sm font-semibold shadow",
  block: "w-full rounded-lg py-1.5 text-xs font-bold",
  invite: "rounded-lg px-7 py-2 text-xs font-black tracking-wide",
};

function resolveColor(gender) {
  if (!gender) return GENDER_COLORS.girls;
  const key = String(gender).trim().toLowerCase();
  return GENDER_COLORS[key] || GENDER_COLORS.girls;
}

export default function GenderButton({
  href,
  gender,
  variant = "schedule",
  className = "",
  children,
}) {
  const variantClass = VARIANT_STYLES[variant] || VARIANT_STYLES.schedule;
  const style = { backgroundColor: resolveColor(gender) };
  const baseClassName = `inline-flex items-center justify-center text-white transition hover:opacity-90 ${variantClass} ${className}`;

  if (href) {
    return (
      <Link href={href} className={baseClassName} style={style}>
        {children}
      </Link>
    );
  }

  return (
    <button type="button" className={baseClassName} style={style}>
      {children}
    </button>
  );
}
