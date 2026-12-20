"use client";

import { formatDate } from "@/lib/utils";
import type { IntentionBooking } from "@/src/types/liturgy";
import Bi from "./Bi";

/**
 * Bookings whose Mass is no longer held (a cancelled date, a removed Mass), by day (see affected.ts).
 * Red on purpose: the office has to move or refund each one. `onOpenDay` opens that day's drawer.
 */
export default function AffectedBanner({
  byDate, onOpenDay,
}: { byDate: Map<string, IntentionBooking[]>; onOpenDay?: (date: string) => void }) {
  if (byDate.size === 0) return null;
  const days = [...byDate.entries()].sort(([a], [b]) => a.localeCompare(b));
  const total = new Set(days.flatMap(([, bs]) => bs.map((b) => b.id))).size;
  return (
    <div role="alert" className="rounded-xl border px-4 py-3 mb-4" style={{ backgroundColor: "var(--error-container)", borderColor: "color-mix(in srgb, var(--error) 45%, transparent)", color: "var(--on-error-container)" }}>
      <p className="font-bold text-sm">
        <Bi ta={`${total} பதிவுகள் நடைபெறாத திருப்பலிக்கு உள்ளன`} en={`${total} booking(s) are on a Mass that is no longer held`} />
      </p>
      <div className="flex flex-wrap gap-2 mt-2">
        {days.map(([date, bs]) => (
          <button
            key={date}
            type="button"
            onClick={() => onOpenDay?.(date)}
            className="px-2.5 py-1 rounded-lg text-xs font-bold border bg-surface-container-lowest"
            style={{ borderColor: "color-mix(in srgb, var(--error) 45%, transparent)", color: "var(--on-error-container)" }}
          >
            {formatDate(date)} · {bs.length}
          </button>
        ))}
      </div>
    </div>
  );
}
