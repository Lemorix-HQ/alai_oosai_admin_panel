"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Bi from "@/components/liturgy/Bi";
import { REGISTER_LABEL } from "@/components/office/labels";
import type { RegisterStats, RegisterType } from "@/types/office";
import MonthButtons from "./MonthButtons";
import { REGISTER_ORDER } from "./SacramentTiles";
import { useReducedMotion } from "./useReducedMotion";

type Detail = NonNullable<RegisterStats["year_detail"]>;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const AXIS = { fill: "var(--on-surface-variant)", fontSize: 11 };
const iconBtn =
  "h-9 w-9 rounded-lg border border-outline-variant text-on-surface flex items-center justify-center disabled:opacity-40 lift-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary";

/** The change against the year before: arrow, count and percent. "new" when there was nothing before. */
function Change({ now, before }: { now: number; before: number }) {
  if (before === 0 && now === 0) return <span className="text-xs text-on-surface-variant">—</span>;
  if (before === 0)
    return (
      <span className="text-xs font-bold text-on-surface-variant">
        <Bi ta="புதிது" en="new" />
      </span>
    );
  const diff = now - before;
  if (diff === 0) return <span className="text-xs text-on-surface-variant">= 0 (0%)</span>;
  const pct = Math.round((Math.abs(diff) / before) * 100);
  return (
    <span className="text-xs font-bold text-on-surface-variant">
      <span aria-hidden="true">{diff > 0 ? "↑" : "↓"}</span>
      <span className="sr-only">{diff > 0 ? "up" : "down"}</span> {Math.abs(diff).toLocaleString("en-IN")} ({pct}%)
    </span>
  );
}

function MonthBars({
  type,
  months,
  year,
  onOpen,
}: {
  type: RegisterType;
  months: number[];
  year: number;
  onOpen: (type: RegisterType, month?: number) => void;
}) {
  const reduced = useReducedMotion();
  const data = months.map((n, i) => ({ month: i + 1, label: MONTHS[i], n }));
  const label = REGISTER_LABEL[type];
  return (
    <>
    <div className="h-28 w-full" role="img" aria-label={`${label.ta} / ${label.en}, ${year}: ${months.join(", ")}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--outline-variant)" strokeDasharray="3 3" vertical={false} />
          {/* The month buttons below are the axis labels. */}
          <XAxis dataKey="label" hide />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} width={28} allowDecimals={false} />
          <Tooltip
            cursor={{ fill: "var(--surface-container)" }}
            contentStyle={{
              backgroundColor: "var(--surface-container-lowest)",
              border: "1px solid var(--outline-variant)",
              borderRadius: 8,
              fontSize: 12,
              color: "var(--on-surface)",
            }}
            labelStyle={{ color: "var(--on-surface)", fontWeight: 700 }}
            itemStyle={{ color: "var(--on-surface)" }}
            formatter={(v) => [Number(v ?? 0).toLocaleString("en-IN"), `${label.en}`]}
            labelFormatter={(l) => `${l} ${year}`}
          />
          <Bar
            dataKey="n"
            fill={`var(--chart-${type})`}
            radius={[3, 3, 0, 0]}
            isAnimationActive={!reduced}
            style={{ cursor: "pointer" }}
            onClick={(d) => {
              const m = (d as unknown as { payload?: { month?: number } })?.payload?.month;
              if (m) onOpen(type, m);
            }}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
    <MonthButtons months={months} onPick={(m) => onOpen(type, m)} axisWidth={28} groupLabel={`${label.ta} / ${label.en}: மாதம் வாரியாகத் திற / open a month`} />
    </>
  );
}

/** One year, month by month, with each register's total and its change on the year before. */
export default function YearDetail({
  year,
  detail,
  loading,
  availableYears,
  onYearChange,
  onClose,
  onOpen,
}: {
  year: number;
  detail: Detail | null | undefined;
  loading?: boolean;
  availableYears: number[];
  onYearChange: (year: number) => void;
  onClose: () => void;
  onOpen: (type: RegisterType, month?: number) => void;
}) {
  const sorted = [...availableYears].sort((a, b) => a - b);
  const idx = sorted.indexOf(year);
  const prev = idx > 0 ? sorted[idx - 1] : undefined;
  const next = idx >= 0 && idx < sorted.length - 1 ? sorted[idx + 1] : undefined;
  // A stale detail (kept while the next year loads) is shown dimmed, never as the new year's numbers.
  const current = detail && detail.year === year ? detail : null;
  const shown = current ?? detail ?? null;
  const hasEntries = shown ? REGISTER_ORDER.some((t) => shown.totals[t] > 0) : false;

  return (
    <section className="bg-surface-container-lowest rounded-xl p-4 shadow-sm space-y-4" aria-label={`ஆண்டு / Year ${year}`}>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={iconBtn} disabled={prev === undefined} onClick={() => prev !== undefined && onYearChange(prev)} aria-label="முந்தைய ஆண்டு / Previous year">
          <span aria-hidden="true">←</span>
        </button>
        <label className="flex items-center gap-2 text-xs font-bold text-on-surface-variant">
          <Bi ta="ஆண்டு" en="Year" />
          <select
            value={year}
            onChange={(e) => onYearChange(Number(e.target.value))}
            className="bg-surface-container-lowest text-on-surface border border-outline-variant rounded-lg px-3 py-2 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {!sorted.includes(year) && <option value={year}>{year}</option>}
            {[...sorted].reverse().map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </label>
        <button type="button" className={iconBtn} disabled={next === undefined} onClick={() => next !== undefined && onYearChange(next)} aria-label="அடுத்த ஆண்டு / Next year">
          <span aria-hidden="true">→</span>
        </button>
        <button
          type="button"
          onClick={onClose}
          className="ml-auto px-4 py-2 rounded-lg text-sm font-bold border border-outline-variant text-on-surface-variant lift-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Bi ta="மூடு" en="Close" />
        </button>
      </div>

      {!shown ? (
        <div className="h-40 rounded-lg bg-surface-container animate-pulse" aria-busy="true" />
      ) : !hasEntries ? (
        <p className="py-8 text-center text-sm text-on-surface-variant">
          <Bi ta={`${year} ஆண்டில் பதிவு இல்லை`} en={`No entries in ${year}`} />
        </p>
      ) : (
        <div className={`grid gap-4 md:grid-cols-2 xl:grid-cols-3 transition-opacity ${current && !loading ? "" : "opacity-50"}`}>
          {REGISTER_ORDER.map((type) => (
            <div key={type} className="rounded-lg border border-outline-variant p-3 space-y-2" style={{ borderTop: `3px solid var(--chart-${type})` }}>
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                  <Bi ta={REGISTER_LABEL[type].ta} en={REGISTER_LABEL[type].en} />
                </p>
                <p className="flex items-baseline gap-2">
                  <button
                    type="button"
                    onClick={() => onOpen(type)}
                    aria-label={`${REGISTER_LABEL[type].ta} / ${REGISTER_LABEL[type].en} ${shown.year}: ${shown.totals[type].toLocaleString("en-IN")} entries, open`}
                    className="text-xl font-black text-on-surface rounded underline decoration-dotted underline-offset-4 hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    {shown.totals[type].toLocaleString("en-IN")}
                  </button>
                  <Change now={shown.totals[type]} before={shown.previous_totals[type]} />
                </p>
              </div>
              {shown.totals[type] === 0 ? (
                <p className="h-9 flex items-center justify-center rounded-md border border-dashed border-outline-variant text-[11px] text-on-surface-variant">
                  <Bi ta="இந்த ஆண்டில் பதிவு இல்லை" en="None this year" />
                </p>
              ) : (
                <MonthBars type={type} months={shown.by_month[type]} year={shown.year} onOpen={onOpen} />
              )}
            </div>
          ))}
        </div>
      )}
      {shown && hasEntries && (
        <p className="text-[11px] text-on-surface-variant">
          <Bi ta="மொத்தத்தையோ மாதத்தையோ சொடுக்கினால் அந்தப் பதிவுகள் திறக்கும்" en="Click a total or a month to open those entries" />
        </p>
      )}
    </section>
  );
}
