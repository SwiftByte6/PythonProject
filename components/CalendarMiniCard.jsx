"use client";

import { useMemo, useState } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

export default function CalendarMiniCard() {
  const [viewDate, setViewDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const today = useMemo(() => new Date(), []);

  const { monthLabel, cells } = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const label = viewDate.toLocaleDateString(undefined, {
      month: "long",
      year: "numeric",
    });

    const firstDayOfWeek = (new Date(year, month, 1).getDay() + 6) % 7; // Mon=0..Sun=6
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const grid = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      grid.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      grid.push(d);
    }

    return { monthLabel: label, cells: grid };
  }, [viewDate]);

  const isToday = (day) =>
    day !== null &&
    viewDate.getFullYear() === today.getFullYear() &&
    viewDate.getMonth() === today.getMonth() &&
    day === today.getDate();

  return (
    <article className="border-2 border-black bg-white p-4 text-black shadow-[4px_4px_0px_#000]">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h4 className="text-base font-black tracking-tight text-black">{monthLabel}</h4>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() =>
              setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))
            }
            aria-label="Previous month"
            className="border-2 border-black bg-[#f7f3df] p-1 hover:bg-[#f5d34e] transition-colors"
          >
            <FiChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() =>
              setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))
            }
            aria-label="Next month"
            className="border-2 border-black bg-[#f7f3df] p-1 hover:bg-[#f5d34e] transition-colors"
          >
            <FiChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((day) => (
          <div key={day} className="py-1 text-[10px] font-black uppercase text-black/50">
            {day}
          </div>
        ))}
        {cells.map((day, idx) =>
          day === null ? (
            <div key={`empty-${idx}`} className="h-7" />
          ) : (
            <div
              key={day}
              className={`flex h-7 items-center justify-center text-xs font-bold border ${
                isToday(day)
                  ? "border-black bg-[#f5d34e] font-black text-black shadow-[2px_2px_0px_#000]"
                  : "border-transparent text-black/80 hover:border-black/20 hover:bg-[#f7f3df]"
              }`}
            >
              {day}
            </div>
          )
        )}
      </div>
    </article>
  );
}
