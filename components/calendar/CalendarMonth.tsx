"use client";

import type { CalendarMass, CalendarMassTime } from "@/src/types/liturgy";
import type { CalendarEntry } from "@/src/types/calendar";
import { WEEKDAYS_EN, WEEKDAYS_TA } from "@/components/liturgy/shared";
import Bi from "@/components/liturgy/Bi";
import { todayIST } from "@/lib/utils";
import { categoryOf, readingLabel } from "./categories";

const pad = (n: number) => String(n).padStart(2, "0");
export const isoDay = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

const MAX_CHIPS = 3;

export const hasBookings = (m: CalendarMass | CalendarMassTime): m is CalendarMass => "booked_names" in m;

/** One merged day: what the grid shows and the day panel lists. */
export interface DayContent {
  entries: CalendarEntry[];
  /** With booking figures for mass_intention.manage; times only for everyone else. */
  masses: (CalendarMass | CalendarMassTime)[];
  gatherings: { code: string; name: string }[];
}

/** Sunday-first month grid of parish entries, Masses (with intention counts) and Anbiyam gatherings. `month` is 0-based. */
export default function CalendarMonth({
  year, month, byDate, onOpenDay,
}: {
  year: number;
  month: number;
  byDate: Map<string, DayContent>;
  onOpenDay: (date: string) => void;
}) {
  const first = new Date(year, month, 1).getDay();
  const count = new Date(year, month + 1, 0).getDate();
  const today = todayIST();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);

  return (
    <div className="bg-surface-container-lowest rounded-xl border overflow-x-auto" style={{ borderColor: "var(--outline-variant)" }}>
      <div className="min-w-[48rem]">
        <div className="grid grid-cols-7 border-b" style={{ borderColor: "var(--outline-variant)", backgroundColor: "var(--surface-container-low)" }}>
          {WEEKDAYS_TA.map((d, i) => (
            <div key={d} className="px-2 py-2 text-xs font-bold" style={{ color: "var(--primary)" }}><Bi ta={d} en={WEEKDAYS_EN[i]} /></div>
          ))}
        </div>
        <div className="grid grid-cols-7 border-l" style={{ borderColor: "var(--outline-variant)" }}>
          {cells.map((d, i) => {
            if (d === null) return <div key={`b${i}`} className="min-h-[7rem] border-b border-r" style={{ borderColor: "var(--outline-variant)", backgroundColor: "var(--surface-container-low)" }} />;
            const date = isoDay(year, month, d);
            const c = byDate.get(date);
            const isToday = date === today;
            const entries = c?.entries ?? [];
            const extra = entries.length - MAX_CHIPS;
            return (
              <div
                key={date}
                role="button"
                tabIndex={0}
                onClick={() => onOpenDay(date)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpenDay(date); } }}
                className="min-h-[7rem] border-b border-r p-1.5 space-y-1 cursor-pointer hover:bg-surface-container-low"
                style={{ borderColor: "var(--outline-variant)", backgroundColor: isToday ? "var(--warning-container)" : undefined }}
              >
                <span className={`text-xs font-bold ${isToday ? "px-1.5 rounded-full" : ""}`} style={isToday ? { backgroundColor: "var(--primary)", color: "var(--on-primary)" } : { color: "var(--on-surface-variant)" }}>{d}</span>
                {entries.slice(0, MAX_CHIPS).map((e) => {
                  const cat = categoryOf(e.category);
                  return (
                    <div key={`${e._id}-${e.date}`} className="rounded px-1.5 py-0.5 text-[11px] leading-tight truncate" style={{ backgroundColor: cat.bg, color: cat.fg }} title={e.title_ta}>
                      {e.time ? <span className="font-mono">{e.time} </span> : null}{e.banns_reading ? `${readingLabel(e.banns_reading, e.banns_total).ta} · ` : ""}{e.title_ta}
                    </div>
                  );
                })}
                {extra > 0 && <div className="text-[11px] text-on-surface-variant">+{extra} மேலும் / more</div>}
                {c && c.masses.length > 0 && (
                  <div className="text-[11px] text-on-surface-variant">
                    <span className="material-symbols-outlined align-middle" style={{ fontSize: 12 }}>church</span>{" "}
                    {c.masses.length} திருப்பலி / Mass
                    {c.masses.some(hasBookings) && <> · {c.masses.reduce((n, m) => n + (hasBookings(m) ? m.booked_names : 0), 0)} பெயர்கள் / names</>}
                  </div>
                )}
                {c && c.gatherings.length > 0 && (
                  <div className="text-[11px]" style={{ color: "var(--primary)" }}>
                    <span className="material-symbols-outlined align-middle" style={{ fontSize: 12 }}>groups</span>{" "}
                    {c.gatherings.length} அன்பியம் / Anbiyam
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
