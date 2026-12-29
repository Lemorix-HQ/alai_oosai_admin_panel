"use client";

import { useRegisterStats } from "@/src/hooks/useOffice";
import type { RegisterStats, RegisterType } from "@/types/office";
import SacramentTiles from "./SacramentTiles";
import YearRangeFilter from "./YearRangeFilter";
import { useOverviewUrl } from "./useOverviewUrl";

function Skeleton() {
  return (
    <div className="space-y-4" aria-busy="true">
      <div className="h-14 rounded-xl bg-surface-container animate-pulse" />
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 rounded-xl bg-surface-container animate-pulse" />
        ))}
      </div>
    </div>
  );
}

export default function RegistersOverview() {
  const url = useOverviewUrl();
  // The tiles and the year choices are all-time: the server narrows `by_year` to the range, so the
  // filter would otherwise lose the years outside it and could never be widened again.
  const { data, isLoading, isError, refetch, isFetching } = useRegisterStats({});
  // The ranged query is what the charts (Tasks 7/8) read; it is warmed here so they do not wait.
  useRegisterStats({ from: url.from, to: url.to, year: url.year }, Boolean(url.from || url.to || url.year));
  const stats = data && data.success !== false ? (data.data as RegisterStats | undefined) : undefined;

  if (isLoading) return <Skeleton />;
  if (isError || !stats) {
    return (
      <div className="bg-error-container text-on-error-container rounded-xl p-4 flex items-center justify-between gap-3">
        <p className="text-sm font-medium">
          புள்ளிவிவரங்களை ஏற்ற முடியவில்லை / Could not load the register statistics.
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="px-4 py-2 rounded-lg text-sm font-bold lift-sm shrink-0"
          style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
        >
          மீண்டும் முயல்க / Retry
        </button>
      </div>
    );
  }

  const years = stats.by_year.map((y) => y.year);
  const empty = Object.values(stats.totals).every((t) => t.count === 0);
  const open = (type: RegisterType) => url.set({ tab: "search", type, from: undefined, to: undefined, year: undefined, month: undefined });

  return (
    <div className="space-y-4">
      <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-wrap items-end justify-between gap-3">
        <p className="text-sm font-medium text-on-surface-variant">
          ஆண்டு வரம்பு / Year range
        </p>
        <YearRangeFilter
          years={years}
          from={url.from}
          to={url.to}
          onChange={(n) => url.set({ from: n.from, to: n.to, year: undefined })}
        />
      </div>
      <SacramentTiles stats={stats} onOpen={open} />
      {empty && (
        <p className="text-sm text-on-surface-variant">
          பதிவுகள் இன்னும் இல்லை; அவை பின்நிரப்பு அல்லது இறக்குமதி மூலம் வரும் / No entries yet — they arrive by backfill or import.
        </p>
      )}
      {/* Task 7/8 mount points */}
    </div>
  );
}
