import type { MeetingSchedule, WeekOfMonth } from "@/src/types";

export const WEEK_OPTIONS: { value: WeekOfMonth; label: string }[] = [
  { value: 1, label: "1st" },
  { value: 2, label: "2nd" },
  { value: 3, label: "3rd" },
  { value: 4, label: "4th" },
  { value: -1, label: "Last" },
];
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function scheduleLabel(s?: MeetingSchedule | null) {
  if (!s) return "No fixed day";
  const week = WEEK_OPTIONS.find((w) => w.value === s.week_of_month)?.label ?? "";
  // Same wording as the API's `meeting_day`: "1st Monday, 18:30".
  return `${week} ${WEEKDAYS[s.weekday] ?? ""}${s.time ? `, ${s.time}` : ""}`;
}

/**
 * The Anbiyam's name to show. Seeded Anbiyams carry only the Tamil name, in
 * `name_ta`, with `name` null — so the Tamil one leads, as on the gathering page.
 */
export function anbiyamName(a: { name?: string | null; name_ta?: string | null }) {
  return a.name_ta || a.name || "";
}
