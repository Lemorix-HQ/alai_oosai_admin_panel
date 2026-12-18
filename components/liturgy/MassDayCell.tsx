"use client";

import type { CalendarMass } from "@/src/types/liturgy";

/** One day of the month grid: its Masses with booked / cap. A red mark means affected bookings on this day. */
export default function MassDayCell({
  day, date, masses, affectedCount, isToday, onOpenMass, onOpenDay,
}: {
  day: number;
  date: string;
  masses: CalendarMass[];
  affectedCount: number;
  isToday: boolean;
  onOpenMass: (m: CalendarMass) => void;
  onOpenDay: (date: string) => void;
}) {
  const sorted = [...masses].sort((a, b) => a.time.localeCompare(b.time));
  return (
    <div className="min-h-[7rem] border-b border-r p-1.5 space-y-1" style={{ borderColor: "#e2e8f0", backgroundColor: isToday ? "#fffbeb" : undefined }}>
      <div className="flex items-center justify-between">
        <span className={`text-xs font-bold ${isToday ? "px-1.5 rounded-full" : ""}`} style={isToday ? { backgroundColor: "#F59E0B", color: "#0D5C63" } : { color: "#596065" }}>{day}</span>
        {affectedCount > 0 && (
          <button
            type="button"
            onClick={() => onOpenDay(date)}
            title="பாதிக்கப்பட்ட பதிவுகள் / Affected bookings"
            className="px-1.5 rounded text-[10px] font-bold"
            style={{ backgroundColor: "#dc2626", color: "#fff" }}
          >
            ! {affectedCount}
          </button>
        )}
      </div>
      {sorted.map((m) => {
        const held = m.held_names ?? 0;
        return (
          <button
            key={`${m.slot_id ?? m.exception_id}`}
            type="button"
            onClick={() => onOpenMass(m)}
            className={`w-full text-left rounded-md border px-1.5 py-1 text-[11px] leading-tight hover:bg-slate-50 ${m.accepts_intentions ? "" : "opacity-60"}`}
            style={{ borderColor: "#dce3e9" }}
          >
            <span className="font-mono font-bold">{m.time}</span> <span>{m.name_ta}</span>
            <span className="block text-slate-500">
              {m.booked_names}{m.max_names != null ? ` / ${m.max_names}` : ""}
              {held > 0 && <span style={{ color: "#b45309" }}> (+{held} நிலுவையில் / pending)</span>}
              {!m.accepts_intentions && ` · ${m.closed_reason_ta ?? "கருத்து இல்லை / none"}`}
            </span>
          </button>
        );
      })}
    </div>
  );
}
