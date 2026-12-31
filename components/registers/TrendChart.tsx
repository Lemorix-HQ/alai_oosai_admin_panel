"use client";

import { useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Bi from "@/components/liturgy/Bi";
import { REGISTER_LABEL } from "@/components/office/labels";
import type { RegisterStats, RegisterType } from "@/types/office";
import { REGISTER_ORDER } from "./SacramentTiles";
import { useReducedMotion } from "./useReducedMotion";

type ByYear = RegisterStats["by_year"];

const AXIS = { fill: "var(--on-surface-variant)", fontSize: 11 };

function TrendTooltip({
  active,
  payload,
  label,
  types,
  partialYear,
}: {
  active?: boolean;
  payload?: { payload?: Record<string, number> }[];
  label?: string | number;
  types: RegisterType[];
  partialYear: number | null;
}) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  return (
    <div
      className="rounded-lg px-3 py-2 text-xs shadow-md"
      style={{
        backgroundColor: "var(--surface-container-lowest)",
        border: "1px solid var(--outline-variant)",
        color: "var(--on-surface)",
      }}
    >
      <p className="font-bold mb-1">{label}</p>
      {partialYear === Number(label) && (
        <p className="mb-1 text-[11px]" style={{ color: "var(--on-surface-variant)" }}>
          <Bi ta="ஆண்டு இன்னும் முடியவில்லை" en="partial year" />
        </p>
      )}
      {types.map((type) => (
        <p key={type} className="flex items-center gap-2 py-0.5">
          <span className="inline-block h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: `var(--chart-${type})` }} />
          <Bi ta={REGISTER_LABEL[type].ta} en={REGISTER_LABEL[type].en} />
          <span className="ml-auto pl-3 font-bold">{Number(row[`real_${type}`] ?? row[type] ?? 0).toLocaleString("en-IN")}</span>
        </p>
      ))}
      <p className="mt-1 text-[11px]" style={{ color: "var(--on-surface-variant)" }}>
        <Bi ta="ஆண்டைத் திறக்க சொடுக்குக" en="Click to open this year" />
      </p>
    </div>
  );
}

/** Entries per year, one line per register. Chips turn lines on and off; a click on a point opens that year. */
export default function TrendChart({
  byYear,
  onPickYear,
  openYear,
  onCloseYear,
}: {
  byYear: ByYear;
  onPickYear: (year: number) => void;
  /** The year whose card is open, shown in the "Open a year" select; the dash closes it. */
  openYear?: number;
  onCloseYear?: () => void;
}) {
  const reduced = useReducedMotion();
  const [active, setActive] = useState<RegisterType[]>(REGISTER_ORDER);
  const sorted = useMemo(() => [...byYear].sort((a, b) => a.year - b.year), [byYear]);
  // The current year is still running, so its count is not comparable with a full year.
  const lastYear = sorted.length ? sorted[sorted.length - 1].year : null;
  const partialYear = lastYear !== null && lastYear === new Date().getUTCFullYear() ? lastYear : null;
  // `type` is the solid line (full years); `type_p` carries the last two points and is drawn dashed.
  const data = useMemo(
    () =>
      sorted.map((row, i) => {
        const out: Record<string, number | null> = { year: row.year };
        for (const t of REGISTER_ORDER) {
          out[`real_${t}`] = row[t];
          if (partialYear === null) out[t] = row[t];
          else {
            out[t] = row.year === partialYear ? null : row[t];
            out[`${t}_p`] = i >= sorted.length - 2 ? row[t] : null;
          }
        }
        return out as Record<string, number> & { year: number };
      }),
    [sorted, partialYear],
  );

  function toggle(type: RegisterType) {
    setActive((cur) => {
      if (!cur.includes(type)) return REGISTER_ORDER.filter((t) => t === type || cur.includes(t));
      return cur.length > 1 ? cur.filter((t) => t !== type) : cur; // at least one stays on
    });
  }

  // Peak year per active type, from the data on screen.
  const peaks = active
    .map((type) => {
      let best: { year: number; n: number } | null = null;
      for (const row of sorted) if (row[type] > 0 && (!best || row[type] > best.n)) best = { year: row.year, n: row[type] };
      return { type, best };
    })
    .filter((p) => p.best);

  const summary =
    data.length > 0
      ? `${data[0].year} ஆண்டு முதல் ${data[data.length - 1].year} வரை ஆண்டு வாரியான பதிவுகள் / Entries per year, ${data[0].year} to ${data[data.length - 1].year}. ` +
        (partialYear !== null ? `${partialYear} ஆண்டு இன்னும் முடியவில்லை / ${partialYear} is a partial year. ` : "") +
        peaks.map((p) => `${REGISTER_LABEL[p.type].ta} / ${REGISTER_LABEL[p.type].en}: உச்சம் / peak ${p.best!.year} (${p.best!.n}).`).join(" ")
      : "No data";

  function pick(state: unknown) {
    const s = state as { activeTooltipIndex?: number | string | null } | undefined;
    const idx = Number(s?.activeTooltipIndex);
    if (Number.isInteger(idx) && data[idx]) onPickYear(Number(data[idx].year));
  }

  return (
    <section className="bg-surface-container-lowest rounded-xl p-4 shadow-sm space-y-3" aria-label="ஆண்டு வாரியான பதிவுகள் / Entries per year">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-on-surface">
          <Bi ta="ஆண்டு வாரியான பதிவுகள்" en="Entries per year" />
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          {REGISTER_ORDER.map((type) => {
            const on = active.includes(type);
            return (
              <button
                key={type}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(type)}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  on
                    ? "border-outline text-on-surface bg-surface-container"
                    : "border-outline-variant text-on-surface-variant opacity-60"
                }`}
              >
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: on ? `var(--chart-${type})` : "transparent", border: `2px solid var(--chart-${type})` }}
                  aria-hidden="true"
                />
                <Bi ta={REGISTER_LABEL[type].ta} en={REGISTER_LABEL[type].en} />
              </button>
            );
          })}
        </div>
      </div>

      {data.length === 0 ? (
        <p className="py-10 text-center text-sm text-on-surface-variant">
          <Bi ta="இந்த வரம்பில் பதிவு இல்லை" en="No entries in this range" />
        </p>
      ) : (
        <>
          <div className="h-64 sm:h-72 w-full" role="img" aria-label={summary}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }} onClick={pick} style={{ cursor: "pointer" }}>
                <CartesianGrid stroke="var(--outline-variant)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="year"
                  type="number"
                  domain={["dataMin", "dataMax"]}
                  tick={AXIS}
                  tickLine={false}
                  axisLine={{ stroke: "var(--outline-variant)" }}
                  allowDecimals={false}
                />
                <YAxis tick={AXIS} tickLine={false} axisLine={false} width={36} allowDecimals={false} />
                <Tooltip
                  content={<TrendTooltip types={REGISTER_ORDER.filter((t) => active.includes(t))} partialYear={partialYear} />}
                  cursor={{ stroke: "var(--outline)", strokeDasharray: "3 3" }}
                />
                {REGISTER_ORDER.filter((t) => active.includes(t)).map((type) => (
                  <Line
                    key={type}
                    type="monotone"
                    dataKey={type}
                    stroke={`var(--chart-${type})`}
                    strokeWidth={2}
                    dot={data.length <= 40 ? { r: 2.5, fill: `var(--chart-${type})`, stroke: "none" } : false}
                    activeDot={{ r: 5, fill: `var(--chart-${type})`, stroke: "var(--surface-container-lowest)", strokeWidth: 2 }}
                    isAnimationActive={!reduced}
                  />
                ))}
                {partialYear !== null &&
                  REGISTER_ORDER.filter((t) => active.includes(t)).map((type) => (
                    <Line
                      key={`${type}_p`}
                      type="monotone"
                      dataKey={`${type}_p`}
                      stroke={`var(--chart-${type})`}
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      dot={data.length < 2 ? { r: 3, fill: `var(--chart-${type})`, stroke: "none" } : false}
                      activeDot={{ r: 5, fill: `var(--chart-${type})`, stroke: "var(--surface-container-lowest)", strokeWidth: 2 }}
                      isAnimationActive={!reduced}
                      legendType="none"
                    />
                  ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
          {partialYear !== null && (
            <p className="text-xs text-on-surface-variant flex items-center gap-2">
              <span aria-hidden="true" className="inline-block w-6 border-t-2 border-dashed border-on-surface-variant" />
              <Bi ta={`${partialYear} ஆண்டு இன்னும் முடியவில்லை`} en={`${partialYear} is a partial year`} />
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {peaks.length > 0 ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-on-surface-variant">
                <span className="font-bold"><Bi ta="உச்ச ஆண்டு" en="Peak year" /></span>
                {peaks.map((p) => (
                  <span key={p.type} className="flex items-center gap-1">
                    <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: `var(--chart-${p.type})` }} aria-hidden="true" />
                    <Bi ta={REGISTER_LABEL[p.type].ta} en={REGISTER_LABEL[p.type].en} />: <strong className="text-on-surface">{p.best!.year}</strong> ({p.best!.n.toLocaleString("en-IN")})
                  </span>
                ))}
              </div>
            ) : (
              <span />
            )}
            <label className="flex items-center gap-2 text-xs font-bold text-on-surface-variant">
              <Bi ta="ஆண்டைத் திற" en="Open a year" />
              <select
                value={openYear !== undefined && data.some((r) => Number(r.year) === openYear) ? String(openYear) : ""}
                onChange={(e) => (e.target.value ? onPickYear(Number(e.target.value)) : onCloseYear?.())}
                className="bg-surface-container-lowest text-on-surface border border-outline-variant rounded-lg px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="">—</option>
                {[...data].reverse().map((r) => (
                  <option key={r.year} value={r.year}>{r.year}</option>
                ))}
              </select>
            </label>
          </div>
        </>
      )}
    </section>
  );
}
