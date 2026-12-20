"use client";

import type { CalendarMass, IntentionBooking, IntentionCalendar } from "@/src/types/liturgy";
import { WEEKDAYS_EN, WEEKDAYS_TA } from "./shared";
import Bi from "./Bi";
import MassDayCell from "./MassDayCell";

const pad = (n: number) => String(n).padStart(2, "0");
export const isoDay = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

/** Sunday-first month grid. `month` is 0-based. */
export default function MonthCalendar({
  year, month, calendar, affected, onOpenMass, onOpenDay,
}: {
  year: number;
  month: number;
  calendar: IntentionCalendar | undefined;
  affected: Map<string, IntentionBooking[]>;
  onOpenMass: (m: CalendarMass) => void;
  onOpenDay: (date: string) => void;
}) {
  const first = new Date(year, month, 1).getDay();
  const count = new Date(year, month + 1, 0).getDate();
  const byDate = new Map((calendar?.days ?? []).map((d) => [d.date.slice(0, 10), d.masses]));
  const now = new Date();
  const today = isoDay(now.getFullYear(), now.getMonth(), now.getDate());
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
            return (
              <MassDayCell
                key={date}
                day={d}
                date={date}
                masses={byDate.get(date) ?? []}
                affectedCount={affected.get(date)?.length ?? 0}
                isToday={date === today}
                onOpenMass={onOpenMass}
                onOpenDay={onOpenDay}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
