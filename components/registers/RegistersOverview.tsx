"use client";

import { useRegisterStats } from "@/src/hooks/useOffice";
import type { RegisterIssue, RegisterStats, RegisterType } from "@/types/office";
import Bi from "@/components/liturgy/Bi";
import MixPanels from "./MixPanels";
import SacramentTiles from "./SacramentTiles";
import TrendChart from "./TrendChart";
import YearDetail from "./YearDetail";
import WorthALook from "./WorthALook";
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
  const hasRange = Boolean(url.from || url.to);
  const yearNum = url.year && /^\d{4}$/.test(url.year) ? Number(url.year) : undefined;

  // All-time: the tiles and the year choices. The server narrows `by_year` to a range, so the
  // filter would otherwise lose the years outside it and could never be widened again.
  const all = useRegisterStats({});
  // Ranged: the trend chart reads this when a range is set, and the all-time data otherwise.
  const ranged = useRegisterStats({ from: url.from, to: url.to }, hasRange);
  // The open year, on its own query so it never blanks the trend chart.
  const yearQ = useRegisterStats({ year: yearNum ? String(yearNum) : undefined }, yearNum !== undefined);

  const unwrap = (d: typeof all.data) => (d && d.success !== false ? (d.data as RegisterStats | undefined) : undefined);
  const stats = unwrap(all.data);
  const trendQ = hasRange ? ranged : all;
  // Until the first ranged answer arrives, keep showing the all-time chart (with an "updating" cue).
  // A 200 with `success: false` is a failure too, not an empty answer.
  const failed = (q: { isError: boolean; data?: typeof all.data }) => (q.isError || q.data?.success === false) && !unwrap(q.data);
  const rangedFailed = hasRange && failed(ranged);
  const trend = hasRange ? (rangedFailed ? undefined : (unwrap(ranged.data) ?? stats)) : stats;
  const updating = hasRange && ranged.isFetching;

  if (all.isLoading) return <Skeleton />;
  if (all.isError || !stats) {
    return (
      <div className="bg-error-container text-on-error-container rounded-xl p-4 flex items-center justify-between gap-3">
        <p className="text-sm font-medium">
          <Bi ta="புள்ளிவிவரங்களை ஏற்ற முடியவில்லை" en="Could not load the register statistics." />
        </p>
        <button
          type="button"
          onClick={() => all.refetch()}
          disabled={all.isFetching}
          className="px-4 py-2 rounded-lg text-sm font-bold lift-sm shrink-0"
          style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
        >
          <Bi ta="மீண்டும் முயல்க" en="Retry" />
        </button>
      </div>
    );
  }

  const years = stats.by_year.map((y) => y.year);
  const empty = Object.values(stats.totals).every((t) => t.count === 0);
  const open = (type: RegisterType) => url.set({ tab: "search", type, from: undefined, to: undefined, year: undefined, month: undefined, issue: undefined });
  const openIssue = (issue: RegisterIssue) => url.set({ tab: "search", issue, type: undefined, from: undefined, to: undefined, year: undefined, month: undefined });
  const pickYear = (y: number) => url.set({ year: String(y) });
  const openMonth = (type: RegisterType, month?: number) =>
    url.set({
      tab: "search",
      type,
      from: String(yearNum),
      to: String(yearNum),
      month: month ? String(month) : undefined,
      year: undefined,
      issue: undefined,
    });

  return (
    <div className="space-y-4">
      <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-wrap items-end justify-between gap-3">
        <p className="text-sm font-medium text-on-surface-variant">
          <Bi ta="ஆண்டு வரம்பு" en="Year range" />
        </p>
        <YearRangeFilter
          years={years}
          from={url.from}
          to={url.to}
          onChange={(n) => url.set({ from: n.from, to: n.to, year: undefined })}
        />
      </div>
      <SacramentTiles stats={stats} onOpen={open} />
      {empty ? (
        <p className="text-sm text-on-surface-variant">
          <Bi ta="பதிவுகள் இன்னும் இல்லை; அவை பின்நிரப்பு அல்லது இறக்குமதி மூலம் வரும்" en="No entries yet — they arrive by backfill or import." />
        </p>
      ) : rangedFailed ? (
        <div className="bg-error-container text-on-error-container rounded-xl p-4 flex items-center justify-between gap-3">
          <p className="text-sm font-medium">
            <Bi ta="வரைபடத்தை ஏற்ற முடியவில்லை" en="Could not load the chart." />
          </p>
          <button
            type="button"
            onClick={() => trendQ.refetch()}
            className="px-4 py-2 rounded-lg text-sm font-bold lift-sm shrink-0"
            style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
          >
            <Bi ta="மீண்டும் முயல்க" en="Retry" />
          </button>
        </div>
      ) : !trend ? (
        <div className="h-72 rounded-xl bg-surface-container animate-pulse" aria-busy="true" />
      ) : (
        <div className={trendQ.isFetching ? "opacity-70 transition-opacity" : "transition-opacity"} aria-busy={trendQ.isFetching}>
          {updating && (
            <p className="mb-1 text-xs font-medium text-on-surface-variant" role="status">
              <Bi ta="புதுப்பிக்கிறது…" en="Updating…" />
            </p>
          )}
          <TrendChart byYear={trend.by_year} onPickYear={pickYear} openYear={yearNum} onCloseYear={() => url.set({ year: undefined })} />
        </div>
      )}
      {yearNum !== undefined && !empty &&
        (failed(yearQ) ? (
          <div className="bg-error-container text-on-error-container rounded-xl p-4 flex items-center justify-between gap-3">
            <p className="text-sm font-medium">
              <Bi ta="ஆண்டு விவரத்தை ஏற்ற முடியவில்லை" en="Could not load this year." />
            </p>
            <button
              type="button"
              onClick={() => yearQ.refetch()}
              className="px-4 py-2 rounded-lg text-sm font-bold lift-sm shrink-0"
              style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
            >
              <Bi ta="மீண்டும் முயல்க" en="Retry" />
            </button>
          </div>
        ) : (
          <YearDetail
            year={yearNum}
            detail={unwrap(yearQ.data)?.year_detail}
            loading={yearQ.isFetching}
            availableYears={years}
            onYearChange={pickYear}
            onClose={() => url.set({ year: undefined })}
            onOpen={openMonth}
          />
        ))}
      {!empty && trend && !rangedFailed && (
        <div className={trendQ.isFetching ? "space-y-4 opacity-70 transition-opacity" : "space-y-4 transition-opacity"}>
          <MixPanels
            mix={trend.mix}
            byMonth={trend.by_month.marriage}
            // No range: from and to stay empty and the browse list fills the open ends with ALL_YEARS.
            onMonth={(m) => url.set({ tab: "search", type: "marriage", from: url.from, to: url.to, month: String(m), year: undefined, issue: undefined })}
          />
          <WorthALook health={trend.health} totals={stats.totals} onOpen={openIssue} />
        </div>
      )}
    </div>
  );
}
