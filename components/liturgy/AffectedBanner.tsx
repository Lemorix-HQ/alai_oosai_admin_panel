"use client";

import { formatDate } from "@/lib/utils";
import type { IntentionBooking } from "@/src/types/liturgy";
import Bi from "./Bi";

/**
 * Bookings whose Mass is no longer held (a cancelled date, a removed Mass). Red on purpose: the office
 * has to move or refund each one. `onOpenDay` opens that day's drawer.
 */
export default function AffectedBanner({
  bookings, onOpenDay,
}: { bookings: IntentionBooking[]; onOpenDay?: (date: string) => void }) {
  if (bookings.length === 0) return null;
  const byDate = new Map<string, number>();
  for (const b of bookings) {
    const dates = new Set(b.occurrences.map((o) => o.date.slice(0, 10)));
    for (const d of dates) byDate.set(d, (byDate.get(d) ?? 0) + 1);
  }
  const days = [...byDate.entries()].sort(([a], [b]) => a.localeCompare(b));
  return (
    <div role="alert" className="rounded-xl border px-4 py-3 mb-4" style={{ backgroundColor: "#fee2e2", borderColor: "#fca5a5", color: "#991b1b" }}>
      <p className="font-bold text-sm">
        <Bi ta={`${bookings.length} பதிவுகள் நடைபெறாத திருப்பலிக்கு உள்ளன`} en={`${bookings.length} booking(s) are on a Mass that is no longer held`} />
      </p>
      <div className="flex flex-wrap gap-2 mt-2">
        {days.map(([date, n]) => (
          <button
            key={date}
            type="button"
            onClick={() => onOpenDay?.(date)}
            className="px-2.5 py-1 rounded-lg text-xs font-bold border bg-white"
            style={{ borderColor: "#fca5a5", color: "#991b1b" }}
          >
            {formatDate(date)} · {n}
          </button>
        ))}
      </div>
    </div>
  );
}
