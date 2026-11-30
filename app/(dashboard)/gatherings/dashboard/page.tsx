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
import {
  currentPeriod,
  periodLabel,
  shiftPeriod,
} from "@/components/gatherings/period";
import { PermissionGate } from "@/src/session/PermissionGate";
import { P } from "@/src/session/permissions";
import { useAbsentees, useGatheringStats } from "@/hooks/useGatherings";
import { useAnbiyams, useMandalams } from "@/hooks/useStructure";
import { formatDate } from "@/lib/utils";
import type { Absentee, Anbiyam, GatheringStats, Mandalam } from "@/src/types";

const RANGES = [6, 12, 24] as const;
const LASTS = [2, 3, 4, 6, 12];

type MissedRow = GatheringStats["missed"][number] & { _id: string };
type AbsenteeRow = Absentee & { _id: string };

const select =
  "shrink-0 field-sizing-content max-w-full px-3 py-2.5 rounded-lg border bg-white text-sm outline-none";
const card = "bg-white rounded-xl border p-4 sm:p-5";
const cardStyle = { borderColor: "#e2e8f0" };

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
          <h2 className="font-bold" style={{ color: "#0D5C63" }}>
            {title}
          </h2>
          {hint && <p className="text-xs text-slate-500">{hint}</p>}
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
  const lastRaw = Number(params.get("last"));
  const last = LASTS.includes(lastRaw) ? lastRaw : 3;

  const to = currentPeriod();
  const from = shiftPeriod(to, -(range - 1));

  const stats = useGatheringStats({ from, to, mandalam_id: mandalamId, anbiyam_id: anbiyamId });
  const absentees = useAbsentees(anbiyamId ? { anbiyam_id: anbiyamId, last } : undefined);
  const { data: mandalamRes } = useMandalams();
  const { data: anbiyamRes } = useAnbiyams(mandalamId ? { mandalam_id: mandalamId } : {});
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
  const present = monthly.reduce((t, m) => t + m.present, 0);
  const eligible = monthly.reduce((t, m) => t + m.eligible, 0);
  const average = eligible > 0 ? Math.round((present / eligible) * 1000) / 10 : null;
  const held = monthly.reduce((t, m) => t + m.held, 0);
  const rangeLabel = `${periodLabel(from)} – ${periodLabel(to)}`;

  const missedRows: MissedRow[] = missed.map((m) => ({ ...m, _id: `${m.anbiyam_id}-${m.period}` }));
  const missedColumns: Column<MissedRow>[] = [
    {
      key: "anbiyam",
      header: "Anbiyam",
      render: (r) => (
        <span>
          <span className="font-mono font-semibold">{r.code}</span>{" "}
          <span className="text-slate-600">{r.name}</span>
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
            {n.secondary && <span className="ml-1.5 text-xs text-slate-500">{n.secondary}</span>}
          </span>
        );
      },
    },
    { key: "family", header: "Family code", render: (r) => <span className="font-mono">{r.family_code}</span> },
    { key: "missed", header: "Missed", render: (r) => `${r.missed} of ${last}` },
  ];

  const selectedHeld = ranking.find((r) => r.anbiyam_id === anbiyamId)?.held;
  const refetching = stats.isFetching && stats.isPlaceholderData;

  return (
    <>
      {/* Filters scope everything below them. */}
      <div className="mb-4 flex flex-wrap gap-2">
        <select
          aria-label="Range"
          value={String(range)}
          onChange={(e) => set({ range: e.target.value === "12" ? undefined : e.target.value })}
          className={select}
          style={{ borderColor: "#dce3e9" }}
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
          style={{ borderColor: "#dce3e9" }}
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
          style={{ borderColor: "#dce3e9" }}
        >
          <option value="">Anbiyam: All</option>
          {anbiyams.map((a) => (
            <option key={a._id} value={a._id}>
              {a.code} · {a.name}
            </option>
          ))}
        </select>
      </div>

      {stats.data && !stats.data.success && (
        <p role="alert" className="text-sm mb-3" style={{ color: "#991b1b" }}>
          {stats.data.message}
        </p>
      )}

      {stats.isLoading ? (
        <p className="text-sm text-slate-500">Loading attendance…</p>
      ) : s ? (
        <div className={`space-y-6 transition-opacity ${refetching ? "opacity-60" : ""}`}>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard
              label="Latest month"
              value={latest ? `${latest.percent}%` : "—"}
              hint={latest ? periodLabel(latest.period) : "No gatherings held"}
              icon="event_available"
            />
            <StatCard
              label={`${range}-month average`}
              value={average === null ? "—" : `${average}%`}
              hint={`${present} of ${eligible} attendances`}
              icon="percent"
            />
            <StatCard label="Gatherings held" value={held} hint={rangeLabel} icon="groups" />
            <StatCard label="Missed" value={missed.length} hint="Due, but never held" icon="event_busy" />
          </div>

          <Section title="Attendance by month" hint={`Present ÷ eligible, ${rangeLabel}. A gap is a month with no gathering.`}>
            <div className={card} style={cardStyle}>
              {held === 0 ? (
                <EmptyState icon="monitoring" title="No gatherings held yet" description="Attendance appears here once a gathering in this range is marked." />
              ) : (
                <>
                  <AttendanceLine monthly={monthly} />
                  <details className="mt-3 text-sm">
                    <summary className="cursor-pointer text-xs font-semibold" style={{ color: "#0D5C63" }}>
                      Show as table
                    </summary>
                    <div className="mt-2 overflow-x-auto">
                      <table className="w-full text-xs" style={{ fontVariantNumeric: "tabular-nums" }}>
                        <thead>
                          <tr className="text-left text-slate-500">
                            <th className="py-1 pr-3 font-semibold">Month</th>
                            <th className="py-1 pr-3 font-semibold">Held</th>
                            <th className="py-1 pr-3 font-semibold">Present / eligible</th>
                            <th className="py-1 font-semibold">%</th>
                          </tr>
                        </thead>
                        <tbody>
                          {monthly.map((m) => (
                            <tr key={m.period} className="border-t" style={{ borderColor: "#e2e8f0" }}>
                              <td className="py-1 pr-3">{periodLabel(m.period)}</td>
                              <td className="py-1 pr-3">{m.held}</td>
                              <td className="py-1 pr-3">{m.held ? `${m.present} / ${m.eligible}` : "—"}</td>
                              <td className="py-1">{m.percent === null ? "—" : `${m.percent}%`}</td>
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
            <Section title="By Anbiyam" hint={`Best attendance first, ${rangeLabel}.`}>
              <div className={`${card} max-h-[28rem] overflow-y-auto`} style={cardStyle}>
                <RankingBars ranking={ranking} />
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
              hint={`Members absent from every one of the last ${last} gatherings held.`}
              aside={
                <select
                  aria-label="Gatherings to look back"
                  value={String(last)}
                  onChange={(e) => set({ last: e.target.value === "3" ? undefined : e.target.value })}
                  className={select}
                  style={{ borderColor: "#dce3e9" }}
                >
                  {LASTS.map((n) => (
                    <option key={n} value={n}>
                      Last {n} gatherings
                    </option>
                  ))}
                </select>
              }
            >
              {absentees.data && !absentees.data.success && (
                <p role="alert" className="text-sm mb-3" style={{ color: "#991b1b" }}>
                  {absentees.data.message}
                </p>
              )}
              {absentees.isLoading ? (
                <p className="text-sm text-slate-500">Loading absentees…</p>
              ) : (
                <ResourceTable
                  rows={absenteeRows}
                  columns={absenteeColumns}
                  rowHref={(r) => `/families/${r.family_id}`}
                  empty={
                    selectedHeld !== undefined && selectedHeld < last
                      ? {
                          icon: "hourglass_empty",
                          title: `Needs ${last} gatherings held`,
                          description: `This Anbiyam has held ${selectedHeld} in the range shown. The list fills in once ${last} gatherings have been marked.`,
                        }
                      : {
                          icon: "how_to_reg",
                          title: "No regular absentees",
                          description: `Nobody missed all of the last ${last} gatherings — or fewer than ${last} have been held so far.`,
                        }
                  }
                />
              )}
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
        <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
          <Dashboard />
        </Suspense>
      </PermissionGate>
    </PageShell>
  );
}
