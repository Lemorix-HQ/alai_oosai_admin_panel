import type { IntentionBooking, IntentionCalendar } from "@/src/types/liturgy";

/**
 * Affected bookings by day, counting only what is really orphaned: a still-scheduled occurrence inside
 * [from, to] whose Mass (date + slot or exception) is not on the calendar. Other dates of the same booking,
 * already-offered ones and dates outside the visible month are ignored.
 */
export function affectedByDate(calendar: IntentionCalendar | undefined, from: string, to: string): Map<string, IntentionBooking[]> {
  const out = new Map<string, IntentionBooking[]>();
  if (!calendar) return out;
  const held = new Set<string>();
  for (const d of calendar.days) {
    for (const m of d.masses) held.add(`${d.date.slice(0, 10)}|${m.slot_id ?? ""}|${m.slot_id ? "" : m.exception_id ?? ""}`);
  }
  for (const b of calendar.affected) {
    const seen = new Set<string>();
    for (const o of b.occurrences) {
      const date = o.date.slice(0, 10);
      if (o.status !== "scheduled" || date < from || date > to) continue;
      if (held.has(`${date}|${o.slot_id ?? ""}|${o.slot_id ? "" : o.exception_id ?? ""}`)) continue;
      if (seen.has(date)) continue;
      seen.add(date);
      out.set(date, [...(out.get(date) ?? []), b]);
    }
  }
  return out;
}
