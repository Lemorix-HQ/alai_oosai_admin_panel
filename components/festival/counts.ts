import type { Festival } from "@/src/types/festival";

/** Calendar days a festival covers (several ceremonies on one date count once) and how many ceremonies it holds. */
export function festivalCounts(f: Pick<Festival, "days">): { days: number; ceremonies: number } {
  return { days: new Set(f.days.map((d) => d.date)).size, ceremonies: f.days.length };
}
