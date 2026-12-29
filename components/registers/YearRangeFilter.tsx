"use client";

import Bi from "@/components/liturgy/Bi";

const selectCls =
  "bg-surface-container-lowest text-on-surface border border-outline-variant rounded-lg px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary";

/** From / to year selects limited to the years that have entries. Empty = open end. */
export default function YearRangeFilter({
  years,
  from,
  to,
  onChange,
}: {
  years: number[];
  from?: string;
  to?: string;
  onChange: (next: { from?: string; to?: string }) => void;
}) {
  function change(next: { from?: string; to?: string }) {
    const f = next.from || undefined;
    const t = next.to || undefined;
    // A reversed pair is swapped rather than refused.
    if (f && t && Number(f) > Number(t)) onChange({ from: t, to: f });
    else onChange({ from: f, to: t });
  }
  const active = Boolean(from || to);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="flex flex-col gap-1 text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
        <Bi ta="தொடக்க ஆண்டு" en="From year" />
        <select className={selectCls} value={from ?? ""} onChange={(e) => change({ from: e.target.value, to })}>
          <option value="">எல்லாம் / Any</option>
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
        <Bi ta="முடிவு ஆண்டு" en="To year" />
        <select className={selectCls} value={to ?? ""} onChange={(e) => change({ from, to: e.target.value })}>
          <option value="">எல்லாம் / Any</option>
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </label>
      <button
        type="button"
        disabled={!active}
        onClick={() => onChange({})}
        className="px-4 py-2 rounded-lg text-sm font-bold border border-outline-variant text-on-surface-variant disabled:opacity-40 lift-sm"
      >
        <Bi ta="அழி" en="Clear" />
      </button>
    </div>
  );
}
