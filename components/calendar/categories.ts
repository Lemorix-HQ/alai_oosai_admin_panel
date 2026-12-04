import type { CalendarCategory } from "@/src/types/calendar";

/** Same ten as the backend's categories.ts, with a chip colour each for the month grid. */
export const CATEGORIES: { key: CalendarCategory; ta: string; en: string; bg: string; fg: string }[] = [
  { key: "feast", ta: "திருவிழா / பக்தி முயற்சி", en: "Feast / devotion", bg: "#fef3c7", fg: "#92400e" },
  { key: "banns", ta: "திருமண அறிவிப்பு", en: "Marriage banns", bg: "#fce7f3", fg: "#9d174d" },
  { key: "funeral", ta: "இரங்கல்", en: "Funeral", bg: "#e5e7eb", fg: "#374151" },
  { key: "sacrament", ta: "அருட்சாதனம்", en: "Sacrament", bg: "#dbeafe", fg: "#1e40af" },
  { key: "sodality", ta: "சபை / இயக்கம்", en: "Sodality", bg: "#ede9fe", fg: "#5b21b6" },
  { key: "collection", ta: "காணிக்கை", en: "Collection", bg: "#dcfce7", fg: "#166534" },
  { key: "diocese", ta: "மறைமாவட்ட அறிவிப்பு", en: "Diocese notice", bg: "#e0f2fe", fg: "#075985" },
  { key: "council", ta: "பங்குப் பேரவை", en: "Parish council", bg: "#ffedd5", fg: "#9a3412" },
  { key: "office", ta: "அலுவலக அறிவிப்பு", en: "Office notice", bg: "#ccfbf1", fg: "#115e59" },
  { key: "general", ta: "பொது அறிவிப்பு", en: "General notice", bg: "#f1f5f9", fg: "#334155" },
];

export const categoryOf = (key: string) => CATEGORIES.find((c) => c.key === key) ?? CATEGORIES[CATEGORIES.length - 1];

export const READING_TA = ["முதல் அறிவிப்பு", "இரண்டாம் அறிவிப்பு", "மூன்றாம் அறிவிப்பு"];
export const READING_EN = ["1st reading", "2nd reading", "3rd reading"];

/** A single reading is just "Marriage banns"; with several, which one it is. */
export function readingLabel(reading: number, total: number | undefined): { ta: string; en: string } {
  if (total === 1) return { ta: "திருமண அறிவிப்பு", en: "Marriage banns" };
  return { ta: READING_TA[reading - 1] ?? "", en: READING_EN[reading - 1] ?? "" };
}

/**
 * The three Sundays strictly before a wedding date, earliest first (1st, 2nd, 3rd).
 * Same rule as the backend's bannsSundays; the server is the authority, this is a preview.
 */
export function bannsSundays(wedding: string): string[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(wedding)) return [];
  const DAY = 86400000;
  const w = new Date(`${wedding}T00:00:00Z`).getTime();
  if (Number.isNaN(w)) return [];
  const before = new Date(w - DAY);
  const last = before.getTime() - before.getUTCDay() * DAY;
  return [14, 7, 0].map((back) => new Date(last - back * DAY).toISOString().slice(0, 10));
}

/** Every yyyy-mm-dd from `start` to `end` inclusive (a one-day entry gives one). */
export function daysBetween(start: string, end: string | null | undefined): string[] {
  const out: string[] = [];
  const last = new Date(`${(end && end >= start ? end : start)}T00:00:00Z`).getTime();
  for (let t = new Date(`${start}T00:00:00Z`).getTime(); t <= last && out.length < 400; t += 86400000) {
    out.push(new Date(t).toISOString().slice(0, 10));
  }
  return out;
}
