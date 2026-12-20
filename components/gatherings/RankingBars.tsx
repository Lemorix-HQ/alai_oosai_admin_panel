"use client";

import { useId } from "react";
import { useRouter } from "next/navigation";
import type { GatheringStats } from "@/src/types";
import { useContainerWidth } from "./useContainerWidth";
import { anbiyamName } from "./schedule";

type Row = GatheringStats["ranking"][number];

const MARK = "var(--primary)"; // teal-600, same hue as the line chart
const TRACK = "var(--surface-container)";
const TEXT = "var(--on-surface)";
const MUTED = "var(--on-surface-variant)";

const ROW = 40;
const BAR = 12;
const VALUE_W = 48; // room for "100%" past the bar end

/** Right end rounded 4px, baseline end square. */
function barPath(x0: number, y0: number, w: number, h: number) {
  const r = Math.min(4, w / 2, h / 2);
  return `M${x0},${y0}H${x0 + w - r}Q${x0 + w},${y0} ${x0 + w},${y0 + r}V${y0 + h - r}Q${x0 + w},${y0 + h} ${x0 + w - r},${y0 + h}H${x0}Z`;
}

/**
 * Cut a label to what fits, estimated by character count. SVG text has no
 * ellipsis, and measuring each of 51 labels in the DOM costs more than it is
 * worth; the full name is in each row's tooltip.
 */
function fit(text: string, maxChars: number) {
  return text.length <= maxChars ? text : `${text.slice(0, Math.max(1, maxChars - 1))}…`;
}

/**
 * Every Anbiyam's attendance over the range, best first. One row per
 * Anbiyam: label above, bar below, so a long Tamil name never squeezes the
 * bar on a phone. An Anbiyam with nothing held or missed says so; one that
 * only missed shows the 0% it earned. With `hrefFor`, each row is a link
 * (keyboard focusable, opens in a new tab on ctrl/middle click).
 */
export default function RankingBars({ ranking, hrefFor }: { ranking: Row[]; hrefFor?: (r: Row) => string }) {
  const router = useRouter();
  const [ref, width] = useContainerWidth<HTMLDivElement>();
  const uid = useId();
  const H = ranking.length * ROW + 4;
  const barMax = Math.max(width - VALUE_W, 40);
  const maxChars = Math.max(8, Math.floor(width / 7));

  const best = ranking.find((r) => r.percent !== null);

  return (
    <div ref={ref} className="w-full">
      <svg
        width="100%"
        height={H}
        viewBox={`0 0 ${width} ${H}`}
        role="img"
        aria-label="Attendance by Anbiyam"
        aria-describedby={`${uid}-d`}
        className="block"
      >
        <title>Attendance by Anbiyam</title>
        <desc id={`${uid}-d`}>
          {ranking.length} Anbiyams ranked by attendance.
          {best ? ` Highest: ${best.code} ${anbiyamName(best)}, ${best.percent}%.` : " None held a gathering in this range."}
        </desc>

        {ranking.map((r, i) => {
          const top = i * ROW + 2;
          const label = fit(`${r.code} · ${anbiyamName(r)}`, maxChars);
          const w = r.percent === null ? 0 : (r.percent / 100) * barMax;
          const tip =
            r.percent === null
              ? `${r.code} ${anbiyamName(r)}: no gatherings held`
              : r.held === 0
                ? `${r.code} ${anbiyamName(r)}: ${r.percent}%, missed every gathering due`
                : `${r.code} ${anbiyamName(r)}: ${r.percent}% over ${r.held} gathering${r.held === 1 ? "" : "s"} held`;
          return (
            <Wrap key={r.anbiyam_id} href={hrefFor?.(r)} label={tip} onGo={(h) => router.push(h)}>
              <title>{hrefFor ? `${tip}. Open history` : tip}</title>
              {/* Hit area: the whole row, not only the painted bar. */}
              <rect x={0} y={top} width={width} height={ROW} fill="transparent" />
              <text x={0} y={top + 12} fontSize={12} fill={TEXT}>
                <tspan fontWeight={700}>{label.slice(0, r.code.length)}</tspan>
                {label.slice(r.code.length)}
              </text>
              <rect x={0} y={top + 18} width={barMax} height={BAR} fill={TRACK} rx={2} />
              {r.percent === null ? (
                <text x={6} y={top + 18 + BAR / 2} dy="0.32em" fontSize={11} fontStyle="italic" fill={MUTED}>
                  no gatherings
                </text>
              ) : (
                <>
                  {w > 0 && (
                    <path
                      d={barPath(0, top + 18, w, BAR)}
                      fill={MARK}
                      className="transition-opacity group-hover:opacity-80"
                    />
                  )}
                  <text
                    x={w + 6}
                    y={top + 18 + BAR / 2}
                    dy="0.32em"
                    fontSize={12}
                    fontWeight={600}
                    fill={TEXT}
                    style={{ fontVariantNumeric: "tabular-nums" }}
                  >
                    {r.percent}%
                  </text>
                </>
              )}
            </Wrap>
          );
        })}
      </svg>
    </div>
  );
}

/** A row: a plain group, or an SVG link that navigates in-app on a plain click. */
function Wrap({ href, label, onGo, children }: { href?: string; label: string; onGo: (href: string) => void; children: React.ReactNode }) {
  if (!href) return <g className="group">{children}</g>;
  return (
    <a
      href={href}
      aria-label={`${label}. Open history`}
      className="group cursor-pointer outline-none [&:hover>rect:first-of-type]:fill-surface-container-low [&:focus-visible>rect:first-of-type]:fill-primary"
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        onGo(href);
      }}
    >
      {children}
    </a>
  );
}
