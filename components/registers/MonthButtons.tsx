"use client";

import { MONTH_EN, MONTH_TA } from "./months";

/**
 * Twelve small buttons, one per month, for keyboard and screen-reader users: a chart bar can only
 * be clicked. Sits directly under a month chart; the name reads "ta / en, count entries".
 */
export default function MonthButtons({
  months,
  onPick,
  axisWidth,
  short,
  groupLabel = "மாதம் வாரியாகத் திற / Open a month",
}: {
  /** Twelve counts, index 0 = January. */
  months: number[];
  onPick: (month: number) => void;
  /** Width in px of the chart's y axis, so the buttons line up under the bars. */
  axisWidth: number;
  /** Three-letter names instead of one letter. */
  short?: boolean;
  /** The group's accessible name; name the register when several groups share a page. */
  groupLabel?: string;
}) {
  return (
    <div className="grid grid-cols-12 pr-1"
      style={{ paddingLeft: axisWidth }} role="group" aria-label={groupLabel}>
      {months.map((n, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onPick(i + 1)}
          title={`${MONTH_EN[i]}: ${n}`}
          aria-label={`${MONTH_TA[i]} / ${MONTH_EN[i]}, ${n} ${n === 1 ? "entry" : "entries"}`}
          className="h-6 rounded text-[11px] font-bold text-on-surface-variant mt-0.5 border border-transparent hover:border-outline-variant hover:text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {short ? MONTH_EN[i].slice(0, 3) : MONTH_EN[i].slice(0, 1)}
        </button>
      ))}
    </div>
  );
}
