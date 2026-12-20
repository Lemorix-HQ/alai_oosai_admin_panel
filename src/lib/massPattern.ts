import type { RulePattern } from '@/src/types/liturgy';

export type MassChangeRepeat = 'once' | 'yearly_date' | 'yearly_nth';

/** The pattern a calendar entry's date stands for: that date once, every year on it, or every year on its nth weekday. Mirrors the API. */
export function patternFor(date: string, repeat: MassChangeRepeat): RulePattern {
  const month = Number(date.slice(5, 7));
  const dom = Number(date.slice(8, 10));
  if (repeat === 'once') return { type: 'once', date: date.slice(0, 10) };
  if (repeat === 'yearly_date') return { type: 'yearly_date', month, day: dom };
  const weekday = new Date(`${date.slice(0, 10)}T00:00:00Z`).getUTCDay();
  // The 29th-31st can only be a 5th weekday: read as "the last".
  return { type: 'yearly_nth', month, weekday, week_of_month: dom >= 29 ? -1 : Math.ceil(dom / 7) };
}
