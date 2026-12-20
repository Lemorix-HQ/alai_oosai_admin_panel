"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import PageShell from "@/components/ui/PageShell";
import EmptyState from "@/components/ui/EmptyState";
import ResourceTable, { type Column } from "@/components/ui/ResourceTable";
import StatusPill from "@/components/ui/StatusPill";
import FamilyAttendanceDialog from "@/components/gatherings/FamilyAttendanceDialog";
import { currentPeriod, periodLabel, shiftPeriod } from "@/components/gatherings/period";
import { anbiyamName } from "@/components/gatherings/schedule";
import { GATHERING_STATUS, GATHERING_VERIFICATION } from "@/components/gatherings/status";
import { PermissionGate } from "@/src/session/PermissionGate";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import { useGatheringHistory } from "@/hooks/useGatherings";
import { useAnbiyams } from "@/hooks/useStructure";
import { formatDate } from "@/lib/utils";
import type { Anbiyam, GatheringRow as ApiRow } from "@/src/types";

type HistoryRow = ApiRow & { _id: string };

const select =
  "shrink-0 field-sizing-content max-w-full px-3 py-2.5 rounded-lg border bg-surface-container-lowest text-sm outline-none";

// The dashboard's ranges. No range in the URL means the API's own default, 24 months.
const RANGES = [6, 12, 24] as const;
const DEFAULT_RANGE = 24;

function History() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { can } = useSession();
  const anbiyamId = params.get("anbiyam_id") || undefined;
  const rangeRaw = Number(params.get("range"));
  const range = (RANGES as readonly number[]).includes(rangeRaw) ? rangeRaw : DEFAULT_RANGE;
  const to = currentPeriod();
  const from = shiftPeriod(to, -(range - 1));
  const [open, setOpen] = useState<HistoryRow | null>(null);

  const { data: anbiyamRes } = useAnbiyams({ status: "active" });
  const anbiyams = (anbiyamRes?.data ?? []) as Anbiyam[];
  const { data, isLoading } = useGatheringHistory(anbiyamId ? { anbiyam_id: anbiyamId, from, to } : undefined);
  const rows: HistoryRow[] = (data?.success ? data.data ?? [] : []).map((r) => ({
    ...r,
    _id: `${r.anbiyam._id}-${r.period}`,
  }));

  function set(key: string, value: string | undefined) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  }
  const pick = (id: string) => set("anbiyam_id", id || undefined);

  const columns: Column<HistoryRow>[] = [
    { key: "month", header: "Month", render: (r) => <span className="font-semibold">{periodLabel(r.period)}</span> },
    {
      key: "date",
      header: "Met on",
      render: (r) => (r.meeting_date ? formatDate(r.meeting_date) : "—"),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <span className="inline-flex flex-wrap items-center gap-1.5">
          <StatusPill label={GATHERING_STATUS[r.status].label} tone={GATHERING_STATUS[r.status].tone} />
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
      key: "families",
      header: "Families",
      render: (r) =>
        r.families_present === null || r.families_total === null
          ? "—"
          : `${r.families_present} / ${r.families_total}`,
    },
    {
      key: "members",
      header: "Members",
      render: (r) => (r.present === null || r.eligible === null ? "—" : `${r.present} / ${r.eligible}`),
    },
    {
      key: "view",
      header: "",
      render: (r) =>
        r.status === "held" ? (
          <button
            type="button"
            className="px-2.5 py-1 rounded-md border bg-surface-container-lowest text-xs font-semibold"
            style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}
            onClick={() => setOpen(r)}
          >
            Who came
          </button>
        ) : null,
    },
  ];

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <select
          aria-label="Anbiyam"
          className={select}
          style={{ borderColor: "var(--outline-variant)" }}
          value={anbiyamId ?? ""}
          onChange={(e) => pick(e.target.value)}
        >
          <option value="">Choose an Anbiyam…</option>
          {anbiyams.map((a) => (
            <option key={a._id} value={a._id}>
              {a.code} · {anbiyamName(a)}
            </option>
          ))}
        </select>
        <select
          aria-label="Range"
          className={select}
          style={{ borderColor: "var(--outline-variant)" }}
          value={String(range)}
          onChange={(e) => set("range", Number(e.target.value) === DEFAULT_RANGE ? undefined : e.target.value)}
        >
          {RANGES.map((r) => (
            <option key={r} value={r}>
              Last {r} months
            </option>
          ))}
        </select>
        <span className="text-xs text-on-surface-variant">
          {periodLabel(from)} – {periodLabel(to)}
        </span>
      </div>

      {data && !data.success && (
        <p role="alert" className="text-sm mb-3" style={{ color: "var(--on-error-container)" }}>
          {data.message}
        </p>
      )}

      {!anbiyamId ? (
        <EmptyState icon="history" title="Choose an Anbiyam" description="Pick one to see its past gatherings." />
      ) : isLoading ? (
        <p className="text-sm text-on-surface-variant">Loading history…</p>
      ) : (
        <ResourceTable
          rows={rows}
          columns={columns}
          empty={{
            icon: "history",
            title: "Nothing recorded yet",
            description: "Gatherings appear here once attendance has been saved.",
          }}
        />
      )}

      <FamilyAttendanceDialog
        key={open?._id}
        anbiyamId={open?.anbiyam._id ?? null}
        period={open?.period ?? null}
        canRecord={can(P.gathering.record)}
        onClose={() => setOpen(null)}
      />
    </>
  );
}

export default function GatheringHistoryPage() {
  return (
    <PageShell
      title="Gathering history"
      subtitle="Past gatherings of one Anbiyam — which families and members came."
      action={
        <Link
          href="/gatherings"
          className="font-bold py-2.5 px-5 rounded-lg inline-flex items-center gap-2 border bg-surface-container-lowest"
          style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}
        >
          ← Gatherings
        </Link>
      }
    >
      <PermissionGate permission={P.gathering.read}>
        <Suspense fallback={<p className="text-sm text-on-surface-variant">Loading…</p>}>
          <History />
        </Suspense>
      </PermissionGate>
    </PageShell>
  );
}
