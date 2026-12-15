/**
 * 'YYYY-MM' helpers for gathering periods. A period is a calendar month in
 * Asia/Kolkata — the backend's notion of "this month" — so the current one is
 * computed in that zone, not the browser's.
 */

export const PERIOD_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Current month in Asia/Kolkata, as 'YYYY-MM'. */
export function currentPeriod(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  })
    .format(new Date())
    .slice(0, 7);
}

export function shiftPeriod(period: string, by: number): string {
  const [y, m] = period.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function format(period: string, opts: Intl.DateTimeFormatOptions): string {
  const [y, m] = period.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", { ...opts, timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, 1)),
  );
}

/** "November 2026". */
export function periodLabel(period: string): string {
  return format(period, { month: "long", year: "numeric" });
}

/** "Nov 26" — for chart axes, where width is scarce. */
export function periodShort(period: string): string {
  return format(period, { month: "short", year: "2-digit" });
}
