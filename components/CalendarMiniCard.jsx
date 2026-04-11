"use client";

import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DateCalendar } from "@mui/x-date-pickers/DateCalendar";

export default function CalendarMiniCard() {
  return (
    <article className="overflow-hidden rounded-[20px] border border-white/20 bg-white p-4 text-slate-900 shadow-[0_10px_30px_rgba(0,0,0,0.08)]">
      <div className="mb-3 flex items-center justify-between">
        <h4 className="text-2xl font-black tracking-tight text-slate-900">March 2026</h4>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-600">Calendar</span>
      </div>

      <div className="rounded-[18px] bg-white p-2">
        <LocalizationProvider dateAdapter={AdapterDayjs}>
          <DateCalendar
            className="w-full"
            sx={{
              width: "100%",
              maxWidth: "none",
              bgcolor: "#ffffff",
              color: "#111827",
              borderRadius: "16px",
              "& .MuiPickersCalendarHeader-root": {
                paddingLeft: 0,
                paddingRight: 0,
              },
              "& .MuiPickersCalendarHeader-label": {
                color: "#111827",
                fontWeight: 700,
              },
              "& .MuiPickersArrowSwitcher-button": {
                color: "#111827",
              },
              "& .MuiDayCalendar-weekDayLabel": {
                color: "rgba(17, 24, 39, 0.55)",
                fontWeight: 700,
              },
              "& .MuiPickersDay-root": {
                color: "#111827",
              },
              "& .MuiPickersDay-root.Mui-selected": {
                bgcolor: "#547ACB",
                color: "#ffffff",
              },
              "& .MuiPickersDay-root.Mui-selected:hover": {
                bgcolor: "#547ACB",
              },
              "& .MuiPickersDay-root:not(.Mui-selected):hover": {
                bgcolor: "rgba(84, 122, 203, 0.12)",
              },
            }}
          />
        </LocalizationProvider>
      </div>
    </article>
  );
}
