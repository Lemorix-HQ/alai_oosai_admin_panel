"use client";

import { Area, AreaChart, ResponsiveContainer } from "recharts";
import Bi from "@/components/liturgy/Bi";
import { REGISTER_LABEL } from "@/components/office/labels";
import type { RegisterStats, RegisterType } from "@/types/office";
import { useReducedMotion } from "./useReducedMotion";

export const REGISTER_ORDER: RegisterType[] = ["baptism", "communion", "confirmation", "marriage", "death"];

function Tile({
  type,
  stats,
  onOpen,
}: {
  type: RegisterType;
  stats: RegisterStats;
  onOpen: (type: RegisterType) => void;
}) {
  const reduced = useReducedMotion();
  const t = stats.totals[type];
  const label = REGISTER_LABEL[type];
  const color = `var(--chart-${type})`;
  const data = stats.by_year.map((y) => ({ year: y.year, n: y[type] }));
  const span =
    t.first_year != null && t.last_year != null
      ? t.first_year === t.last_year
        ? String(t.first_year)
        : `${t.first_year}–${t.last_year}`
      : "";

  return (
    <button
      type="button"
      onClick={() => onOpen(type)}
      className="text-left bg-surface-container-lowest rounded-xl p-4 shadow-sm lift flex flex-col gap-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      style={{ borderTop: `3px solid ${color}` }}
    >
      <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
        <Bi ta={label.ta} en={label.en} />
      </p>
      <p className="text-2xl font-black text-on-surface">{t.count.toLocaleString("en-IN")}</p>
      <p className="text-xs text-on-surface-variant min-h-4">{span}</p>
      {t.count === 0 ? (
        <div
          className="mt-1 h-9 rounded-md border border-dashed border-outline-variant flex items-center justify-center text-[11px] text-on-surface-variant"
        >
          <Bi ta="இன்னும் பதிவு இல்லை" en="None entered yet" />
        </div>
      ) : (
        <div className="mt-1 h-9" style={{ color }} aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
              <Area
                type="monotone"
                dataKey="n"
                stroke="currentColor"
                fill="currentColor"
                fillOpacity={0.18}
                strokeWidth={1.5}
                dot={false}
                isAnimationActive={!reduced}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </button>
  );
}

/** Five all-time tiles. Counts ignore the year range; a tile opens the Search tab for its type. */
export default function SacramentTiles({
  stats,
  onOpen,
}: {
  stats: RegisterStats;
  onOpen: (type: RegisterType) => void;
}) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
      {REGISTER_ORDER.map((type) => (
        <Tile key={type} type={type} stats={stats} onOpen={onOpen} />
      ))}
    </div>
  );
}
