"use client";

import { useId, useState } from "react";
import type { GatheringStats } from "@/src/types";
import { periodLabel, periodShort } from "./period";
import { useContainerWidth } from "./useContainerWidth";

type Month = GatheringStats["monthly"][number];

/** Mark hue — teal-600, validated for chroma and contrast on white (dataviz check). */
const MARK = "var(--primary)";
const GRID = "var(--outline-variant)";
const TEXT = "var(--on-surface)";
const MUTED = "var(--on-surface-variant)"; // slate-500, 4.8:1 on white

const H = 220;
const M = { top: 16, right: 48, bottom: 28, left: 40 };
const TICKS = [0, 25, 50, 75, 100];

/**
 * Monthly attendance, one series, y fixed at 0–100%.
 *
 * A month with nothing held or missed has no percent and breaks the line:
 * drawing through it would invent a value. A missed month is a real 0%.
 */
export default function AttendanceLine({ monthly }: { monthly: Month[] }) {
  const [ref, width] = useContainerWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const uid = useId();

  const n = monthly.length;
  const innerW = Math.max(width - M.left - M.right, 40);
  const innerH = H - M.top - M.bottom;
  const x = (i: number) => M.left + (n <= 1 ? innerW / 2 : (i * innerW) / (n - 1));
  const y = (p: number) => M.top + innerH - (p / 100) * innerH;

  // Consecutive months with a value: one path each.
  const runs: number[][] = [];
  monthly.forEach((m, i) => {
    if (m.percent === null) return;
    const last = runs[runs.length - 1];
    if (last && last[last.length - 1] === i - 1) last.push(i);
    else runs.push([i]);
  });

  const line = (run: number[]) =>
    run.map((i, k) => `${k ? "L" : "M"}${x(i)},${y(monthly[i].percent as number)}`).join("");
  const area = (run: number[]) =>
    `${line(run)}L${x(run[run.length - 1])},${y(0)}L${x(run[0])},${y(0)}Z`;

  const lastIdx = runs.length ? runs[runs.length - 1].slice(-1)[0] : null;

  // Keep month labels about 48px apart.
  const stride = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(innerW / 48))));

  function pick(clientX: number, rect: DOMRect) {
    if (!n) return;
    const px = clientX - rect.left;
    const i = n <= 1 ? 0 : Math.round(((px - M.left) / innerW) * (n - 1));
    setActive(Math.min(n - 1, Math.max(0, i)));
  }

  const a = active !== null ? monthly[active] : null;
  const first = monthly[0]?.period;
  const end = monthly[n - 1]?.period;
  const desc =
    n === 0
      ? "No months to show."
      : `Monthly gathering attendance, ${periodLabel(first)} to ${periodLabel(end)}. ` +
        (lastIdx !== null
          ? `Latest: ${monthly[lastIdx].percent}% in ${periodLabel(monthly[lastIdx].period)}.`
          : "No gatherings held in this range.");

  return (
    <div ref={ref} className="relative w-full">
      <svg
        width="100%"
        height={H}
        viewBox={`0 0 ${width} ${H}`}
        role="img"
        aria-describedby={`${uid}-d`}
        aria-label="Monthly attendance chart"
        tabIndex={0}
        className="block outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
        onPointerMove={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
        onPointerLeave={() => setActive(null)}
        onFocus={() => setActive(lastIdx ?? n - 1)}
        onBlur={() => setActive(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") setActive((i) => Math.max(0, (i ?? n) - 1));
          if (e.key === "ArrowRight") setActive((i) => Math.min(n - 1, (i ?? -1) + 1));
        }}
      >
        <title id={`${uid}-t`}>Monthly attendance</title>
        <desc id={`${uid}-d`}>{desc}</desc>

        {TICKS.map((t) => (
          <g key={t}>
            <line x1={M.left} x2={M.left + innerW} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} />
            <text
              x={M.left - 6}
              y={y(t)}
              dy="0.32em"
              textAnchor="end"
              fontSize={11}
              fill={MUTED}
              style={{ fontVariantNumeric: "tabular-nums" }}
            >
              {t}%
            </text>
          </g>
        ))}

        {/* Counted back from the latest month, so the newest always has a label. */}
        {monthly.map((m, i) =>
          (n - 1 - i) % stride === 0 ? (
            <text key={m.period} x={x(i)} y={H - 8} textAnchor="middle" fontSize={11} fill={MUTED}>
              {periodShort(m.period)}
            </text>
          ) : null,
        )}

        {runs.map((r) =>
          r.length > 1 ? (
            <g key={`run-${r[0]}`}>
              <path d={area(r)} fill={MARK} opacity={0.1} />
              <path
                d={line(r)}
                fill="none"
                stroke={MARK}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </g>
          ) : null,
        )}

        {/* A lone month between gaps has no line, so it gets a dot. */}
        {runs.map((r) =>
          r.length === 1 && r[0] !== lastIdx ? (
            <circle
              key={`dot-${r[0]}`}
              cx={x(r[0])}
              cy={y(monthly[r[0]].percent as number)}
              r={4}
              fill={MARK}
              stroke="var(--surface-container-lowest)"
              strokeWidth={2}
            />
          ) : null,
        )}

        {lastIdx !== null && (
          <g>
            <circle
              cx={x(lastIdx)}
              cy={y(monthly[lastIdx].percent as number)}
              r={4}
              fill={MARK}
              stroke="var(--surface-container-lowest)"
              strokeWidth={2}
            />
            <text
              x={x(lastIdx) + 8}
              y={y(monthly[lastIdx].percent as number)}
              dy="0.32em"
              fontSize={12}
              fontWeight={700}
              fill={TEXT}
            >
              {monthly[lastIdx].percent}%
            </text>
          </g>
        )}

        {a && active !== null && (
          <g pointerEvents="none">
            <line x1={x(active)} x2={x(active)} y1={M.top} y2={y(0)} stroke="var(--outline)" strokeWidth={1} />
            {a.percent !== null && (
              <circle cx={x(active)} cy={y(a.percent)} r={5} fill={MARK} stroke="var(--surface-container-lowest)" strokeWidth={2} />
            )}
          </g>
        )}
      </svg>

      {a && active !== null && (
        <div
          role="status"
          className="pointer-events-none absolute top-0 z-10 rounded-lg border bg-surface-container-lowest px-3 py-2 text-xs shadow-md"
          style={{
            borderColor: GRID,
            left: Math.min(Math.max(x(active) - 70, 0), Math.max(width - 140, 0)),
            width: 140,
          }}
        >
          <div className="text-base font-black" style={{ color: TEXT }}>
            {a.percent === null ? "No gatherings" : `${a.percent}%`}
          </div>
          <div className="font-semibold text-on-surface-variant">{periodLabel(a.period)}</div>
          {a.percent !== null && (
            <div className="text-on-surface-variant">
              {a.present} of {a.eligible} · {a.held} held
            </div>
          )}
        </div>
      )}
    </div>
  );
}
