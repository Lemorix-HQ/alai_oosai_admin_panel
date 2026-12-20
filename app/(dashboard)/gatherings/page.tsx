"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import PageShell from "@/components/ui/PageShell";
import FilterBar from "@/components/ui/FilterBar";
import ResourceTable, { type Column } from "@/components/ui/ResourceTable";
import StatusPill from "@/components/ui/StatusPill";
import RescheduleDialog from "@/components/gatherings/RescheduleDialog";
import ScheduleDialog from "@/components/gatherings/ScheduleDialog";
import VerifyQueue from "@/components/gatherings/VerifyQueue";
import { anbiyamName } from "@/components/gatherings/schedule";
import { GATHERING_STATUS, GATHERING_VERIFICATION } from "@/components/gatherings/status";
import { PermissionGate } from "@/src/session/PermissionGate";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import { useGatheringMonth } from "@/hooks/useGatherings";
import { useMandalams } from "@/hooks/useStructure";
import { formatDate } from "@/lib/utils";
import {
  PERIOD_RE,
  currentPeriod,
  periodLabel,
  shiftPeriod,
} from "@/components/gatherings/period";
import type { GatheringRow as ApiRow, Mandalam } from "@/src/types";

/** ResourceTable keys rows by `_id`; a gathering row has none, so the Anbiyam's id stands in. */
type GatheringRow = ApiRow & { _id: string };

const btn = "px-2.5 py-1 rounded-md border bg-surface-container-lowest text-xs font-semibold";

function GatheringsList() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { can } = useSession();

  const raw = params.get("period");
  const period =
    raw && PERIOD_RE.test(raw) ? raw : currentPeriod();
  const mandalamId = params.get("mandalam_id") ?? undefined;

  const { data, isLoading } = useGatheringMonth({
    period,
    mandalam_id: mandalamId,
  });
  const { data: mandalamRes } = useMandalams();
  const mandalams = (mandalamRes?.data ?? []) as Mandalam[];

  const [dialog, setDialog] = useState<{
    row: GatheringRow;
    mode: "move" | "cancel";
  } | null>(null);
  const [scheduling, setScheduling] = useState<GatheringRow | null>(null);

  const canRecord = can(P.gathering.record);
  const canSchedule = can(P.gathering.schedule);

  function go(by: number) {
    const next = new URLSearchParams(params.toString());
    next.set("period", shiftPeriod(period, by));
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  }

  // The month list is one Anbiyam per row, so the search box filters here.
  const q = (params.get("q") ?? "").trim().toLowerCase();
  const hit = (s?: string | null) => (s ?? "").toLowerCase().includes(q);
  const rows: GatheringRow[] = (data?.success ? data.data ?? [] : [])
    .filter(
      (r) =>
        !q || hit(r.anbiyam.code) || hit(r.anbiyam.name) || hit(r.anbiyam.name_ta),
    )
    .map((r) => ({ ...r, _id: r.anbiyam._id }));

  const columns: Column<GatheringRow>[] = [
    {
      key: "anbiyam",
      header: "Anbiyam",
      render: (r) => (
        <span>
          <span className="font-mono font-semibold">{r.anbiyam.code}</span>{" "}
          <span className="text-on-surface-variant">{anbiyamName(r.anbiyam)}</span>
        </span>
      ),
    },
    {
      key: "date",
      header: "Date",
      render: (r) => {
        const d = r.meeting_date ?? r.scheduled_date;
        const moved =
          r.meeting_date &&
          r.scheduled_date &&
          r.meeting_date.slice(0, 10) !== r.scheduled_date.slice(0, 10);
        return (
          <span className="inline-flex flex-wrap items-center gap-1.5">
            {d ? formatDate(d) : "—"}
            {moved && <StatusPill label="moved" tone="info" />}
          </span>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <span className="inline-flex flex-wrap items-center gap-1.5">
          <StatusPill
            label={GATHERING_STATUS[r.status].label}
            tone={GATHERING_STATUS[r.status].tone}
          />
          {r.status === "held" && r.verification !== "verified" && (
            <StatusPill
              label={GATHERING_VERIFICATION[r.verification].label}
              tone={GATHERING_VERIFICATION[r.verification].tone}
            />
          )}
        </span>
      ),
    },
    {
      key: "present",
      header: "Present / Eligible",
      secondary: true,
      render: (r) =>
        r.present === null || r.eligible === null
          ? "—"
          : `${r.present} / ${r.eligible}`,
    },
    {
      key: "percent",
      header: "%",
      secondary: true,
      render: (r) => (r.percent === null ? "—" : `${r.percent}%`),
    },
    {
      key: "actions",
      header: "",
      tableOnly: true,
      render: (r) => {
        const held = r.status === "held";
        return (
          <span className="inline-flex flex-wrap gap-1.5 justify-end">
            <Link
              href={`/gatherings/${r.anbiyam._id}/${r.period}`}
              className={btn}
              style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}
            >
              {canRecord ? (held ? "Edit" : "Mark") : "View"}
            </Link>
            {canSchedule && r.status === "unscheduled" && (
              <button
                className={btn}
                style={{ borderColor: "var(--primary)", color: "var(--primary)" }}
                onClick={() => setScheduling(r)}
              >
                Schedule
              </button>
            )}
            {canSchedule && !held && r.status !== "unscheduled" && (
              <>
                <button
                  className={btn}
                  style={{ borderColor: "var(--outline-variant)" }}
                  onClick={() => setDialog({ row: r, mode: "move" })}
                >
                  Move
                </button>
                {r.status !== "cancelled" && (
                  <button
                    className={btn}
                    style={{ borderColor: "color-mix(in srgb, var(--error) 40%, transparent)", color: "var(--on-error-container)" }}
                    onClick={() => setDialog({ row: r, mode: "cancel" })}
                  >
                    Cancel
                  </button>
                )}
              </>
            )}
          </span>
        );
      },
    },
  ];

  return (
    <>
      {can(P.gathering.verify) && <VerifyQueue />}
      <div className="mb-4 flex items-center gap-2">
        <button
          onClick={() => go(-1)}
          aria-label="Previous month"
          className={btn}
          style={{ borderColor: "var(--outline-variant)" }}
        >
          <span className="material-symbols-outlined text-[18px] align-middle">
            chevron_left
          </span>
        </button>
        <h2
          className="font-bold min-w-36 text-center"
          style={{ color: "var(--primary)" }}
        >
          {periodLabel(period)}
        </h2>
        <button
          onClick={() => go(1)}
          aria-label="Next month"
          className={btn}
          style={{ borderColor: "var(--outline-variant)" }}
        >
          <span className="material-symbols-outlined text-[18px] align-middle">
            chevron_right
          </span>
        </button>
      </div>

      <FilterBar
        searchPlaceholder="Search…"
        filters={[
          {
            key: "mandalam_id",
            label: "Mandalam",
            options: mandalams.map((m) => ({
              value: m._id,
              label: `${m.code} · ${m.name}`,
            })),
          },
        ]}
      />

      {data && !data.success && (
        <p role="alert" className="text-sm mb-3" style={{ color: "var(--on-error-container)" }}>
          {data.message}
        </p>
      )}

      {isLoading ? (
        <p className="text-sm text-on-surface-variant">Loading gatherings…</p>
      ) : (
        <ResourceTable
          rows={rows}
          columns={columns}
          rowHref={(r) => `/gatherings/${r.anbiyam._id}/${r.period}`}
          empty={{
            icon: "groups",
            title: "No gatherings this month",
            description:
              "Set a meeting schedule on an Anbiyam, or choose another month.",
          }}
        />
      )}

      <RescheduleDialog
        key={dialog?.row.anbiyam._id}
        row={dialog?.row ?? null}
        mode={dialog?.mode ?? "move"}
        onClose={() => setDialog(null)}
      />
      <ScheduleDialog
        key={scheduling ? `s-${scheduling.anbiyam._id}` : undefined}
        row={scheduling}
        onClose={() => setScheduling(null)}
      />
    </>
  );
}

export default function GatheringsPage() {
  return (
    <PageShell
      title="Gatherings"
      subtitle="Monthly Anbiyam gatherings — who met, and who was there."
      action={
        <PermissionGate permission={P.gathering.read}>
          <span className="inline-flex flex-wrap gap-2">
          <Link
            href="/gatherings/history"
            className="font-bold py-2.5 px-5 rounded-lg inline-flex items-center gap-2 border bg-surface-container-lowest"
            style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}
          >
            <span className="material-symbols-outlined text-[20px]">history</span>
            History
          </Link>
          <Link
            href="/gatherings/dashboard"
            className="font-bold py-2.5 px-5 rounded-lg inline-flex items-center gap-2 shadow-sm"
            style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
          >
            <span className="material-symbols-outlined text-[20px]">
              monitoring
            </span>
            Dashboard
          </Link>
          </span>
        </PermissionGate>
      }
    >
      <Suspense fallback={<p className="text-sm text-on-surface-variant">Loading…</p>}>
        <GatheringsList />
      </Suspense>
    </PageShell>
  );
}
