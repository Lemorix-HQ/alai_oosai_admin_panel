"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import PageShell from "@/components/ui/PageShell";
import StatCard from "@/components/ui/StatCard";
import EmptyState from "@/components/ui/EmptyState";
import ResourceTable, { type Column } from "@/components/ui/ResourceTable";
import AttendanceLine from "@/components/gatherings/AttendanceLine";
import RankingBars from "@/components/gatherings/RankingBars";
import { memberName } from "@/components/gatherings/memberName";
import { anbiyamName } from "@/components/gatherings/schedule";
import {
  currentPeriod,
  periodLabel,
  shiftPeriod,
} from "@/components/gatherings/period";
import { PermissionGate } from "@/src/session/PermissionGate";
import { P } from "@/src/session/permissions";
import { useAbsentees, useFamilyAbsentees, useGatheringStats } from "@/hooks/useGatherings";
import { useAnbiyams, useMandalams } from "@/hooks/useStructure";
import { formatDate } from "@/lib/utils";
import type { Absentee, Anbiyam, FamilyAbsentee, GatheringStats, Mandalam } from "@/src/types";

const RANGES = [6, 12, 24] as const;
const LASTS = [2, 3, 4, 6, 12];

type MissedRow = GatheringStats["missed"][number] & { _id: string };
type AbsenteeRow = Absentee & { _id: string };
type FamilyAbsenteeRow = FamilyAbsentee & { _id: string };

const select =
  "shrink-0 field-sizing-content max-w-full px-3 py-2.5 rounded-lg border bg-surface-container-lowest text-sm outline-none";
const card = "bg-surface-container-lowest rounded-xl border p-4 sm:p-5";
const cardStyle = { borderColor: "var(--outline-variant)" };

function Section({
  title,
  hint,
  children,
  aside,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <section className="min-w-0">
      <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-bold" style={{ color: "var(--primary)" }}>
            {title}
          </h2>
          {hint && <p className="text-xs text-on-surface-variant">{hint}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Dashboard() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const rangeRaw = Number(params.get("range"));
  const range = (RANGES as readonly number[]).includes(rangeRaw) ? rangeRaw : 12;
  const mandalamId = params.get("mandalam_id") || undefined;
  const anbiyamId = params.get("anbiyam_id") || undefined;
  // Which attendance the charts and the absentee list follow: people, or households.
  const by: "member" | "family" = params.get("by") === "family" ? "family" : "member";
  const lastRaw = Number(params.get("last"));
  const last = LASTS.includes(lastRaw) ? lastRaw : 3;

  const to = currentPeriod();
  const from = shiftPeriod(to, -(range - 1));

  const stats = useGatheringStats({ from, to, mandalam_id: mandalamId, anbiyam_id: anbiyamId });
  const absentees = useAbsentees(anbiyamId && by === "member" ? { anbiyam_id: anbiyamId, last } : undefined);
  const familyAbsentees = useFamilyAbsentees(anbiyamId && by === "family" ? { anbiyam_id: anbiyamId, last } : undefined);
  const { data: mandalamRes } = useMandalams();
  const { data: anbiyamRes } = useAnbiyams(
    mandalamId ? { mandalam_id: mandalamId, status: "active" } : { status: "active" },
  );
  const mandalams = (mandalamRes?.data ?? []) as Mandalam[];
  const anbiyams = (anbiyamRes?.data ?? []) as Anbiyam[];

  function set(changes: Record<string, string | undefined>) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const s = stats.data?.success ? stats.data.data : undefined;
  const monthly = s?.monthly ?? [];
  const ranking = s?.ranking ?? [];
  const missed = s?.missed ?? [];

  const latest = [...monthly].reverse().find((m) => m.percent !== null);
  const latestFamily = [...monthly].reverse().find((m) => m.family_percent !== null);
  const present = monthly.reduce((t, m) => t + m.present, 0);
  const eligible = monthly.reduce((t, m) => t + m.eligible, 0);
  const average = eligible > 0 ? Math.round((present / eligible) * 1000) / 10 : null;
  const famPresent = monthly.reduce((t, m) => t + m.families_present, 0);
  const famTotal = monthly.reduce((t, m) => t + m.families_total, 0);
  const familyAverage = famTotal > 0 ? Math.round((famPresent / famTotal) * 1000) / 10 : null;
  // The charts draw one percentage; the toggle picks which, and the counts beside it follow.
  const chartMonthly =
    by === "family"
      ? monthly.map((m) => ({ ...m, percent: m.family_percent, present: m.families_present, eligible: m.families_total }))
      : monthly;
  // The server orders by member %, so family mode re-sorts: best first, nothing-held last.
  const chartRanking =
    by === "family"
      ? ranking
          .map((r) => ({ ...r, percent: r.family_percent }))
          .sort((x, y) =>
            x.percent === null || y.percent === null
              ? x.percent === y.percent ? x.code.localeCompare(y.code) : x.percent === null ? 1 : -1
              : y.percent - x.percent || x.code.localeCompare(y.code),
          )
      : ranking;
  const held = monthly.reduce((t, m) => t + m.held, 0);
  // A missed gathering is a 0%, not an empty month, so the chart shows whenever any month has a figure.
  const anyFigure = monthly.some((m) => m.percent !== null || m.family_percent !== null);
  const rangeLabel = `${periodLabel(from)} – ${periodLabel(to)}`;

  const missedRows: MissedRow[] = missed.map((m) => ({ ...m, _id: `${m.anbiyam_id}-${m.period}` }));
  const missedColumns: Column<MissedRow>[] = [
    {
      key: "anbiyam",
      header: "Anbiyam",
      render: (r) => (
        <span>
          <span className="font-mono font-semibold">{r.code}</span>{" "}
          <span className="text-on-surface-variant">{anbiyamName(r)}</span>
        </span>
      ),
    },
    { key: "month", header: "Month", render: (r) => periodLabel(r.period) },
    { key: "date", header: "Date", render: (r) => (r.date ? formatDate(r.date) : "—") },
  ];

  const absenteeRows: AbsenteeRow[] = (absentees.data?.success ? absentees.data.data ?? [] : []).map(
    (a) => ({ ...a, _id: a.member_id }),
  );
  const absenteeColumns: Column<AbsenteeRow>[] = [
    {
      key: "name",
      header: "Name",
      render: (r) => {
        const n = memberName(r);
        return (
          <span>
            {n.primary}
            {n.secondary && <span className="ml-1.5 text-xs text-on-surface-variant">{n.secondary}</span>}
          </span>
        );
      },
    },
    { key: "family", header: "Family code", render: (r) => <span className="font-mono">{r.family_code}</span> },
    { key: "missed", header: "Missed", render: (r) => `${r.missed} of ${last}` },
  ];

  const familyAbsenteeRows: FamilyAbsenteeRow[] = (
    familyAbsentees.data?.success ? familyAbsentees.data.data ?? [] : []
  ).map((a) => ({ ...a, _id: a.family_id }));
  const familyAbsenteeColumns: Column<FamilyAbsenteeRow>[] = [
    { key: "family", header: "Family code", render: (r) => <span className="font-mono font-semibold">{r.family_code}</span> },
    { key: "missed", header: "Missed", render: (r) => `${r.missed} of ${last}` },
  ];
  const absenteeState = by === "family" ? familyAbsentees : absentees;

  const refetching = stats.isFetching && stats.isPlaceholderData;

  return (
    <>
      {/* Filters scope everything below them. */}
      <div className="mb-4 flex flex-wrap gap-2">
        <select
          aria-label="Count by"
          value={by}
          onChange={(e) => set({ by: e.target.value === "family" ? "family" : undefined })}
          className={select}
          style={{ borderColor: "var(--outline-variant)" }}
        >
          <option value="member">Chart: by members</option>
          <option value="family">Chart: by families</option>
        </select>
        <select
          aria-label="Range"
          value={String(range)}
          onChange={(e) => set({ range: e.target.value === "12" ? undefined : e.target.value })}
          className={select}
          style={{ borderColor: "var(--outline-variant)" }}
        >
          {RANGES.map((r) => (
            <option key={r} value={r}>
              Last {r} months
            </option>
          ))}
        </select>
        <select
          aria-label="Mandalam"
          value={mandalamId ?? ""}
          onChange={(e) => set({ mandalam_id: e.target.value || undefined, anbiyam_id: undefined })}
          className={select}
          style={{ borderColor: "var(--outline-variant)" }}
        >
          <option value="">Mandalam: All</option>
          {mandalams.map((m) => (
            <option key={m._id} value={m._id}>
              {m.code} · {m.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Anbiyam"
          value={anbiyamId ?? ""}
          onChange={(e) => set({ anbiyam_id: e.target.value || undefined })}
          className={select}
          style={{ borderColor: "var(--outline-variant)" }}
        >
          <option value="">Anbiyam: All</option>
          {anbiyams.map((a) => (
            <option key={a._id} value={a._id}>
              {a.code} · {anbiyamName(a)}
            </option>
          ))}
        </select>
      </div>

      {stats.data && !stats.data.success && (
        <p role="alert" className="text-sm mb-3" style={{ color: "var(--on-error-container)" }}>
          {stats.data.message}
        </p>
      )}

      {stats.isLoading ? (
        <p className="text-sm text-on-surface-variant">Loading attendance…</p>
      ) : s ? (
        <div className={`space-y-6 transition-opacity ${refetching ? "opacity-60" : ""}`}>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            <StatCard
              label="Latest month · members"
              value={latest ? `${latest.percent}%` : "—"}
              hint={latest ? periodLabel(latest.period) : "No verified gatherings"}
              icon="event_available"
            />
            <StatCard
              label="Latest month · families"
              value={latestFamily ? `${latestFamily.family_percent}%` : "—"}
              hint={latestFamily ? periodLabel(latestFamily.period) : "No verified gatherings"}
              icon="home"
            />
            <StatCard
              label={`${range}-month average · members`}
              value={average === null ? "—" : `${average}%`}
              hint={`${present} of ${eligible} attendances`}
              icon="percent"
            />
            <StatCard
              label={`${range}-month average · families`}
              value={familyAverage === null ? "—" : `${familyAverage}%`}
              hint={`${famPresent} of ${famTotal} family attendances`}
              icon="house"
            />
            <StatCard label="Gatherings held" value={held} hint={rangeLabel} icon="groups" />
            <StatCard label="Missed" value={missed.length} hint="Due, but never held" icon="event_busy" />
          </div>

          <Section title="Attendance by month" hint={`${by === "family" ? "Families present" : "Members present"} ÷ everyone in the Anbiyams shown, ${rangeLabel}. A missed gathering counts its whole Anbiyam as absent; upcoming, cancelled and unverified ones count for nothing. A family counts as present when any member came.`}>
            <div className={card} style={cardStyle}>
              {!anyFigure ? (
                <EmptyState icon="monitoring" title="No attendance yet" description="Attendance appears here once a gathering in this range is marked, or is missed." />
              ) : (
                <>
                  <AttendanceLine monthly={chartMonthly} />
                  <details className="mt-3 text-sm">
                    <summary className="cursor-pointer text-xs font-semibold" style={{ color: "var(--primary)" }}>
                      Show as table
                    </summary>
                    <div className="mt-2 overflow-x-auto">
                      <table className="w-full text-xs" style={{ fontVariantNumeric: "tabular-nums" }}>
                        <thead>
                          <tr className="text-left text-on-surface-variant">
                            <th className="py-1 pr-3 font-semibold">Month</th>
                            <th className="py-1 pr-3 font-semibold">Held</th>
                            <th className="py-1 pr-3 font-semibold">Members</th>
                            <th className="py-1 pr-3 font-semibold">Member %</th>
                            <th className="py-1 pr-3 font-semibold">Families</th>
                            <th className="py-1 font-semibold">Family %</th>
                          </tr>
                        </thead>
                        <tbody>
                          {monthly.map((m) => (
                            <tr key={m.period} className="border-t" style={{ borderColor: "var(--outline-variant)" }}>
                              <td className="py-1 pr-3">{periodLabel(m.period)}</td>
                              <td className="py-1 pr-3">{m.held}</td>
                              <td className="py-1 pr-3">{m.eligible ? `${m.present} / ${m.eligible}` : "—"}</td>
                              <td className="py-1 pr-3">{m.percent === null ? "—" : `${m.percent}%`}</td>
                              <td className="py-1 pr-3">{m.families_total ? `${m.families_present} / ${m.families_total}` : "—"}</td>
                              <td className="py-1">{m.family_percent === null ? "—" : `${m.family_percent}%`}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </details>
                </>
              )}
            </div>
          </Section>

          {ranking.length > 1 && (
            <Section title="By Anbiyam" hint={`Best attendance first, ${rangeLabel}. Click an Anbiyam to open its history.`}>
              <div className={`${card} max-h-[28rem] overflow-y-auto`} style={cardStyle}>
                <RankingBars ranking={chartRanking} hrefFor={(r) => `/gatherings/history?anbiyam_id=${r.anbiyam_id}&range=${range}`} />
              </div>
            </Section>
          )}

          <Section title="Missed gatherings" hint="Scheduled, past their date, and never marked.">
            <ResourceTable
              rows={missedRows}
              columns={missedColumns}
              rowHref={(r) => `/gatherings/${r.anbiyam_id}/${r.period}`}
              empty={{ icon: "task_alt", title: "No missed gatherings", description: "Every gathering due in this range was held or cancelled." }}
            />
          </Section>

          {anbiyamId && (
            <Section
              title="Regular absentees"
              hint={`${by === "family" ? "Families with nobody at" : "Members absent from"} every one of the last ${last} gatherings held.`}
              aside={
                <select
                  aria-label="Gatherings to look back"
                  value={String(last)}
                  onChange={(e) => set({ last: e.target.value === "3" ? undefined : e.target.value })}
                  className={select}
                  style={{ borderColor: "var(--outline-variant)" }}
                >
                  {LASTS.map((n) => (
                    <option key={n} value={n}>
                      Last {n} gatherings
                    </option>
                  ))}
                </select>
              }
            >
              {absenteeState.data && !absenteeState.data.success && (
                <p role="alert" className="text-sm mb-3" style={{ color: "var(--on-error-container)" }}>
                  {absenteeState.data.message}
                </p>
              )}
              {absenteeState.isLoading ? (
                <p className="text-sm text-on-surface-variant">Loading absentees…</p>
              ) : by === "family" && familyAbsentees.data?.success ? (
                <ResourceTable
                  rows={familyAbsenteeRows}
                  columns={familyAbsenteeColumns}
                  rowHref={(r) => `/families/${r.family_id}`}
                  empty={{
                    icon: "how_to_reg",
                    title: "No regular absentees",
                    description: `Every family had someone at one of the last ${last} gatherings, or fewer than ${last} have been held yet.`,
                  }}
                />
              ) : by === "member" && absentees.data?.success ? (
                // The API looks back over the Anbiyam's last N gatherings of all
                // time and answers [] when fewer than N were ever held, so an
                // empty list cannot say which of the two it means.
                <ResourceTable
                  rows={absenteeRows}
                  columns={absenteeColumns}
                  rowHref={(r) => `/families/${r.family_id}`}
                  empty={{
                    icon: "how_to_reg",
                    title: "No regular absentees",
                    description: `Nobody missed all of the last ${last} gatherings, or fewer than ${last} have been held yet.`,
                  }}
                />
              ) : null}
            </Section>
          )}
        </div>
      ) : null}
    </>
  );
}

export default function GatheringsDashboardPage() {
  return (
    <PageShell
      title="Attendance dashboard"
      subtitle="How well each Anbiyam gathers, month by month."
      breadcrumb={[{ href: "/gatherings", label: "Gatherings" }, { label: "Dashboard" }]}
    >
      <PermissionGate
        permission={P.gathering.read}
        fallback={
          <EmptyState
            icon="lock"
            title="You cannot view attendance"
            description="Viewing gathering attendance needs the gathering.read permission."
          />
        }
      >
        <Suspense fallback={<p className="text-sm text-on-surface-variant">Loading…</p>}>
          <Dashboard />
        </Suspense>
      </PermissionGate>
    </PageShell>
  );
}
