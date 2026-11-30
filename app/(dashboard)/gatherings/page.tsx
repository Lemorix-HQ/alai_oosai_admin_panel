"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import PageShell from "@/components/ui/PageShell";
import FilterBar from "@/components/ui/FilterBar";
import ResourceTable, { type Column } from "@/components/ui/ResourceTable";
import StatusPill, { type Tone } from "@/components/ui/StatusPill";
import RescheduleDialog from "@/components/gatherings/RescheduleDialog";
import { PermissionGate } from "@/src/session/PermissionGate";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import { useGatheringMonth } from "@/hooks/useGatherings";
import { useMandalams } from "@/hooks/useStructure";
import { formatDate } from "@/lib/utils";
import type {
  GatheringRow as ApiRow,
  GatheringStatus,
  Mandalam,
} from "@/src/types";

/** ResourceTable keys rows by `_id`; a gathering row has none, so the Anbiyam's id stands in. */
type GatheringRow = ApiRow & { _id: string };

const TONE: Record<GatheringStatus, Tone> = {
  held: "success",
  missed: "danger",
  due: "warning",
  upcoming: "info",
  cancelled: "neutral",
  unscheduled: "neutral",
};

const LABEL: Record<GatheringStatus, string> = {
  held: "Held",
  missed: "Missed",
  due: "Due",
  upcoming: "Upcoming",
  cancelled: "Cancelled",
  unscheduled: "Unscheduled",
};

/** Current month in Asia/Kolkata, as 'YYYY-MM' — the backend's notion of today. */
function currentPeriod(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  })
    .format(new Date())
    .slice(0, 7);
}

function shiftPeriod(period: string, by: number): string {
  const [y, m] = period.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function periodLabel(period: string): string {
  const [y, m] = period.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, 1)));
}

const btn = "px-2.5 py-1 rounded-md border bg-white text-xs font-semibold";

function GatheringsList() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { can } = useSession();

  const raw = params.get("period");
  const period =
    raw && /^\d{4}-(0[1-9]|1[0-2])$/.test(raw) ? raw : currentPeriod();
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

  const canRecord = can(P.gathering.record);
  const canSchedule = can(P.gathering.schedule);

  function go(by: number) {
    const next = new URLSearchParams(params.toString());
    next.set("period", shiftPeriod(period, by));
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  }

  const rows: GatheringRow[] = data?.success
    ? (data.data ?? []).map((r) => ({ ...r, _id: r.anbiyam._id }))
    : [];

  const columns: Column<GatheringRow>[] = [
    {
      key: "anbiyam",
      header: "Anbiyam",
      render: (r) => (
        <span>
          <span className="font-mono font-semibold">{r.anbiyam.code}</span>{" "}
          <span className="text-slate-600">{r.anbiyam.name}</span>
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
        <StatusPill label={LABEL[r.status]} tone={TONE[r.status]} />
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
        const markable = r.status !== "unscheduled" && r.status !== "cancelled";
        return (
          <span className="inline-flex flex-wrap gap-1.5 justify-end">
            <Link
              href={`/gatherings/${r.anbiyam._id}/${r.period}`}
              className={btn}
              style={{ borderColor: "#dce3e9", color: "#0D5C63" }}
            >
              {canRecord && markable ? (held ? "Edit" : "Mark") : "View"}
            </Link>
            {canSchedule && !held && (
              <>
                <button
                  className={btn}
                  style={{ borderColor: "#dce3e9" }}
                  onClick={() => setDialog({ row: r, mode: "move" })}
                >
                  Move
                </button>
                {r.status !== "cancelled" && (
                  <button
                    className={btn}
                    style={{ borderColor: "#fecaca", color: "#991b1b" }}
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
      <div className="mb-4 flex items-center gap-2">
        <button
          onClick={() => go(-1)}
          aria-label="Previous month"
          className={btn}
          style={{ borderColor: "#dce3e9" }}
        >
          <span className="material-symbols-outlined text-[18px] align-middle">
            chevron_left
          </span>
        </button>
        <h2
          className="font-bold min-w-36 text-center"
          style={{ color: "#0D5C63" }}
        >
          {periodLabel(period)}
        </h2>
        <button
          onClick={() => go(1)}
          aria-label="Next month"
          className={btn}
          style={{ borderColor: "#dce3e9" }}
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
        <p role="alert" className="text-sm mb-3" style={{ color: "#991b1b" }}>
          {data.message}
        </p>
      )}

      {isLoading ? (
        <p className="text-sm text-slate-500">Loading gatherings…</p>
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
          <Link
            href="/gatherings/dashboard"
            className="font-bold py-2.5 px-5 rounded-lg inline-flex items-center gap-2 shadow-sm"
            style={{ backgroundColor: "#F59E0B", color: "#0D5C63" }}
          >
            <span className="material-symbols-outlined text-[20px]">
              monitoring
            </span>
            Dashboard
          </Link>
        </PermissionGate>
      }
    >
      <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
        <GatheringsList />
      </Suspense>
    </PageShell>
  );
}
