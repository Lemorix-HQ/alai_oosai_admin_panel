"use client";

import { use } from "react";
import PageShell from "@/components/ui/PageShell";
import StatusPill, { type Tone } from "@/components/ui/StatusPill";
import AttendanceSheet from "@/components/gatherings/AttendanceSheet";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import { useGatheringRoster } from "@/hooks/useGatherings";
import { formatDate } from "@/lib/utils";
import type { GatheringStatus } from "@/src/types";

const STATUS: Record<GatheringStatus, { label: string; tone: Tone }> = {
  held: { label: "Held", tone: "success" },
  missed: { label: "Missed", tone: "danger" },
  due: { label: "Due", tone: "warning" },
  upcoming: { label: "Upcoming", tone: "info" },
  cancelled: { label: "Cancelled", tone: "neutral" },
  unscheduled: { label: "Unscheduled", tone: "neutral" },
};

function periodLabel(period: string): string {
  const [y, m] = period.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, 1)),
  );
}

/**
 * Attendance for one Anbiyam's gathering in one month. The month list links
 * every row here; whether it is a sheet to tick or a record to read depends on
 * `gathering.record`.
 */
export default function GatheringAttendancePage({
  params,
}: {
  params: Promise<{ anbiyamId: string; period: string }>;
}) {
  const { anbiyamId, period } = use(params);
  const { can } = useSession();
  const { data, isLoading } = useGatheringRoster(anbiyamId, period);
  const roster = data?.success ? data.data : undefined;
  const row = roster?.row;

  const anbiyamName = row ? row.anbiyam.name_ta || row.anbiyam.name || "" : "";
  const shown = row ? (row.meeting_date ?? row.scheduled_date) : null;

  return (
    <PageShell
      title={row ? `${row.anbiyam.code} · ${anbiyamName}` : "Gathering"}
      subtitle={`${periodLabel(period)}${shown ? ` · ${formatDate(shown)}` : ""}`}
      action={row ? <StatusPill label={STATUS[row.status].label} tone={STATUS[row.status].tone} /> : undefined}
    >
      {isLoading ? (
        <p className="text-sm text-slate-500">Loading attendance…</p>
      ) : data && !data.success ? (
        <p role="alert" className="text-sm" style={{ color: "#991b1b" }}>
          {data.message || "Could not load this gathering."}
        </p>
      ) : roster ? (
        <AttendanceSheet
          roster={roster}
          canRecord={can(P.gathering.record)}
          canSchedule={can(P.gathering.schedule)}
        />
      ) : null}
    </PageShell>
  );
}
