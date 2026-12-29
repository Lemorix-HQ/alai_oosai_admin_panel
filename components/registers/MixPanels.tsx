"use client";

import type { ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Bi from "@/components/liturgy/Bi";
import type { RegisterStats } from "@/types/office";
import MonthButtons from "./MonthButtons";
import { MONTH_EN, MONTH_SHORT, MONTH_TA } from "./months";
import { useReducedMotion } from "./useReducedMotion";

type Mix = RegisterStats["mix"];

const AXIS = { fill: "var(--on-surface-variant)", fontSize: 11 };
const fmt = (n: number) => n.toLocaleString("en-IN");

const TOOLTIP_STYLE = {
  backgroundColor: "var(--surface-container-lowest)",
  border: "1px solid var(--outline-variant)",
  borderRadius: 8,
  fontSize: 12,
  color: "var(--on-surface)",
};

function Panel({ ta, en, summary, note, children }: { ta: string; en: string; summary?: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section className="bg-surface-container-lowest rounded-xl p-4 shadow-sm space-y-3" aria-label={`${ta} / ${en}`}>
      <h3 className="text-sm font-bold text-on-surface">
        <Bi ta={ta} en={en} />
      </h3>
      {summary ? (
        <div role="img" aria-label={summary}>
          {children}
        </div>
      ) : (
        children
      )}
      {note}
    </section>
  );
}

function NotEnough() {
  return (
    <p className="py-8 text-center text-sm text-on-surface-variant">
      <Bi ta="போதிய தரவு இல்லை" en="Not enough data yet" />
    </p>
  );
}

/** Plain styled horizontal bars: label, track, count. No chart library needed. */
function HBars({ rows, color, animate }: { rows: { label: string; n: number }[]; color: string; animate: boolean }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <ul className="space-y-1.5">
      {rows.map((r) => (
        <li key={r.label} className="flex items-center gap-2 text-xs">
          <span className="w-24 shrink-0 text-on-surface-variant truncate" title={r.label}>{r.label}</span>
          <span className="flex-1 h-4 rounded bg-surface-container overflow-hidden" aria-hidden="true">
            <span
              className={`block h-full rounded ${animate ? "transition-[width] duration-500" : ""}`}
              style={{ width: `${(r.n / max) * 100}%`, backgroundColor: color }}
            />
          </span>
          <span className="w-12 shrink-0 text-right font-bold text-on-surface">{fmt(r.n)}</span>
        </li>
      ))}
    </ul>
  );
}

function MarriagesByMonth({ months, onMonth, reduced }: { months: number[]; onMonth?: (month: number) => void; reduced: boolean }) {
  const total = months.reduce((a, b) => a + b, 0);
  if (months.length !== 12 || total === 0) return <NotEnough />;
  // The two lowest months (ties broken by the earlier month) are muted.
  const order = months.map((n, i) => ({ n, i })).sort((a, b) => a.n - b.n || a.i - b.i);
  const low = order.slice(0, 2).map((x) => x.i).sort((a, b) => a - b);
  const data = months.map((n, i) => ({ month: i + 1, label: MONTH_SHORT[i], n, low: low.includes(i) }));
  const summary = `திருமணங்கள் மாத வாரியாக / Marriages by month: ${data.map((d) => `${d.label} ${d.n}`).join(", ")}`;
  return (
    <>
      <div className="h-44 w-full" role="img" aria-label={summary}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--outline-variant)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={{ stroke: "var(--outline-variant)" }} interval={0} hide={Boolean(onMonth)} />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} width={32} allowDecimals={false} />
            <Tooltip
              cursor={{ fill: "var(--surface-container)" }}
              contentStyle={TOOLTIP_STYLE}
              labelStyle={{ color: "var(--on-surface)", fontWeight: 700 }}
              itemStyle={{ color: "var(--on-surface)" }}
              formatter={(v) => [fmt(Number(v ?? 0)), "Marriages"]}
            />
            <Bar
              dataKey="n"
              radius={[3, 3, 0, 0]}
              isAnimationActive={!reduced}
              style={onMonth ? { cursor: "pointer" } : undefined}
              onClick={(d) => {
                const m = (d as unknown as { payload?: { month?: number } })?.payload?.month;
                if (m && onMonth) onMonth(m);
              }}
            >
              {data.map((d) => (
                <Cell key={d.month} fill={d.low ? "var(--outline-variant)" : "var(--chart-marriage)"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      {onMonth && <MonthButtons months={months} onPick={onMonth} axisWidth={32} short />}
      <p className="text-xs text-on-surface-variant">
        <Bi
          ta={`குறைவான மாதங்கள்: ${MONTH_TA[low[0]]} (${months[low[0]]}), ${MONTH_TA[low[1]]} (${months[low[1]]})`}
          en={`Quietest months: ${MONTH_EN[low[0]]} (${months[low[0]]}) and ${MONTH_EN[low[1]]} (${months[low[1]]})`}
        />
      </p>
    </>
  );
}

function AgeAtMarriage({ rows, reduced }: { rows: Mix["marriage_age_by_decade"]; reduced: boolean }) {
  if (rows.length < 2) return <NotEnough />;
  const data = rows.map((r) => ({ ...r, label: `${r.decade}s` }));
  const summary = `திருமண வயது சராசரி / Average age at marriage by decade: ${data.map((d) => `${d.label} groom ${d.groom}, bride ${d.bride}`).join("; ")}`;
  return (
    <>
      <div className="h-44 w-full" role="img" aria-label={summary}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--outline-variant)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={{ stroke: "var(--outline-variant)" }} />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} width={32} domain={["dataMin - 2", "dataMax + 2"]} tickFormatter={(v) => String(Math.round(Number(v)))} />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              labelStyle={{ color: "var(--on-surface)", fontWeight: 700 }}
              itemStyle={{ color: "var(--on-surface)" }}
              formatter={(v, name) => [Number(v ?? 0).toFixed(1), name === "groom" ? "Groom" : "Bride"]}
            />
            <Line type="monotone" dataKey="groom" stroke="var(--chart-baptism)" strokeWidth={2} dot={{ r: 3, fill: "var(--chart-baptism)", stroke: "none" }} isAnimationActive={!reduced} />
            <Line type="monotone" dataKey="bride" stroke="var(--chart-marriage)" strokeWidth={2} strokeDasharray="5 3" dot={{ r: 3, fill: "var(--chart-marriage)", stroke: "none" }} isAnimationActive={!reduced} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-on-surface-variant">
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-5 border-t-2" style={{ borderColor: "var(--chart-baptism)" }} aria-hidden="true" />
          <Bi ta="மணமகன்" en="Groom" />
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-5 border-t-2 border-dashed" style={{ borderColor: "var(--chart-marriage)" }} aria-hidden="true" />
          <Bi ta="மணமகள்" en="Bride" />
        </span>
      </div>
    </>
  );
}

/** A stacked bar: segments for Male / Female, the unrecorded share muted. */
function SexSplit({ rows }: { rows: Mix["baptism_sex"] }) {
  const total = rows.reduce((a, r) => a + r.n, 0);
  if (total === 0) return <NotEnough />;
  const color = (label: string) =>
    /not recorded/i.test(label) ? "var(--outline-variant)" : /female/i.test(label) ? "var(--chart-marriage)" : "var(--chart-baptism)";
  const summary = `திருமுழுக்கு பாலினம் / Baptisms by sex: ${rows.map((r) => `${r.label} ${r.n}`).join(", ")}`;
  return (
    <>
      <div className="flex h-6 w-full overflow-hidden rounded" role="img" aria-label={summary}>
        {rows.filter((r) => r.n > 0).map((r) => (
          <span key={r.label} title={`${r.label}: ${fmt(r.n)}`} style={{ width: `${(r.n / total) * 100}%`, backgroundColor: color(r.label) }} />
        ))}
      </div>
      <ul className="space-y-1 text-xs">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center gap-2" style={/not recorded/i.test(r.label) ? { color: "var(--on-surface-variant)" } : undefined}>
            <span className="inline-block h-2.5 w-2.5 rounded-sm shrink-0" style={{ backgroundColor: color(r.label) }} aria-hidden="true" />
            <span>
              {/not recorded/i.test(r.label) ? <Bi ta="பதிவாகவில்லை" en="Not recorded" /> : /female/i.test(r.label) ? <Bi ta="பெண்" en="Female" /> : /male/i.test(r.label) ? <Bi ta="ஆண்" en="Male" /> : r.label}
            </span>
            <span className="ml-auto font-bold text-on-surface">{fmt(r.n)}</span>
            <span className="w-12 text-right text-on-surface-variant">{((r.n / total) * 100).toFixed(1)}%</span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Marriages by month, age at death, age at marriage, baptisms by sex and how marriages were announced. */
export default function MixPanels({
  mix,
  byMonth,
  onMonth,
}: {
  mix: Mix;
  /** Twelve marriage counts for the active range, index 0 = January. */
  byMonth: number[];
  /** A click on a marriage month bar (1-12). Absent: bars are not clickable. */
  onMonth?: (month: number) => void;
}) {
  const reduced = useReducedMotion();
  const deathTotal = mix.death_age_bands.reduce((a, r) => a + r.n, 0);
  const bannsTotal = mix.marriage_banns.reduce((a, r) => a + r.n, 0);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Panel ta="மாத வாரியாகத் திருமணங்கள்" en="Marriages by month">
        <MarriagesByMonth months={byMonth} onMonth={onMonth} reduced={reduced} />
      </Panel>
      <Panel ta="இறக்கும் வயது" en="Age at death" summary={deathTotal ? `இறக்கும் வயது / Age at death: ${mix.death_age_bands.map((r) => `${r.label} ${r.n}`).join(", ")}` : undefined}>
        {deathTotal ? <HBars rows={mix.death_age_bands} color="var(--chart-death)" animate={!reduced} /> : <NotEnough />}
      </Panel>
      <Panel ta="திருமண வயது சராசரி (தசாப்தம்)" en="Average age at marriage, by decade">
        <AgeAtMarriage rows={mix.marriage_age_by_decade} reduced={reduced} />
      </Panel>
      <Panel ta="திருமுழுக்கு — பாலினம்" en="Baptisms by sex">
        <SexSplit rows={mix.baptism_sex} />
      </Panel>
      <Panel ta="திருமண அறிவிப்பு முறை" en="How marriages were announced" summary={bannsTotal ? `திருமண அறிவிப்பு / How marriages were announced: ${mix.marriage_banns.map((r) => `${r.label} ${r.n}`).join(", ")}` : undefined}>
        {bannsTotal ? <HBars rows={mix.marriage_banns} color="var(--chart-marriage)" animate={!reduced} /> : <NotEnough />}
      </Panel>
    </div>
  );
}
