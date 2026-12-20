"use client";

import Link from "next/link";
import SlideOver from "@/components/ui/SlideOver";
import StatusPill from "@/components/ui/StatusPill";
import { useGatheringRoster } from "@/hooks/useGatherings";
import { formatDate } from "@/lib/utils";
import { memberName } from "./memberName";
import { anbiyamName } from "./schedule";
import { periodLabel } from "./period";
import { GATHERING_VERIFICATION } from "./status";

function nameOf(m: { name: string; name_ta?: string | null }) {
  const { primary, secondary } = memberName(m);
  return secondary ? `${primary} (${secondary})` : primary || "Unknown member";
}

/**
 * Who came to one Anbiyam's gathering, family by family. A family is present if
 * any of its members was ticked; the members who came are named under it.
 * Read-only — "Edit" goes to the attendance sheet for anyone who can record.
 */
export default function FamilyAttendanceDialog({
  anbiyamId,
  period,
  canRecord,
  onClose,
}: {
  anbiyamId: string | null;
  period: string | null;
  canRecord: boolean;
  onClose: () => void;
}) {
  const { data, isLoading } = useGatheringRoster(anbiyamId ?? undefined, period ?? undefined);
  if (!anbiyamId || !period) return null;

  const roster = data?.success ? data.data : undefined;
  const families = [...(roster?.families ?? [])].sort((a, b) => a.serial_in_anbiyam - b.serial_in_anbiyam);
  const rows = families.map((f) => ({ family: f, came: f.members.filter((m) => m.present) }));
  const row = roster?.row;
  // The month's own figures (taken when it was saved); the list below is today's roll.
  const shownPresent = row?.families_present ?? rows.filter((r) => r.came.length > 0).length;
  const shownTotal = row?.families_total ?? families.length;
  const former = roster?.former_attendees ?? [];

  return (
    <SlideOver
      open
      title={`${row ? `${row.anbiyam.code} · ${anbiyamName(row.anbiyam)}` : "Gathering"} — ${periodLabel(period)}`}
      description={row?.meeting_date ? `Met on ${formatDate(row.meeting_date)}` : undefined}
      onClose={onClose}
    >
      {isLoading && <p className="text-sm text-on-surface-variant">Loading…</p>}
      {data && !data.success && (
        <p role="alert" className="text-sm" style={{ color: "var(--on-error-container)" }}>
          {data.message}
        </p>
      )}
      {row && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-bold" style={{ color: "var(--primary)" }}>
              Families {shownPresent} / {shownTotal}
            </span>
            <span className="text-on-surface-variant">
              · Members {row.present ?? 0} / {row.eligible ?? "—"}
            </span>
            {row.verification !== "verified" && (
              <StatusPill
                label={GATHERING_VERIFICATION[row.verification].label}
                tone={GATHERING_VERIFICATION[row.verification].tone}
              />
            )}
          </div>

          <ul className="space-y-2">
            {rows.map(({ family, came }) => (
              <li
                key={family._id}
                className="rounded-lg border px-3 py-2.5"
                style={{ borderColor: "var(--outline-variant)" }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold">{family.family_code}</span>
                  <StatusPill label={came.length ? "Present" : "Absent"} tone={came.length ? "success" : "neutral"} />
                </div>
                {came.length > 0 && (
                  <p className="mt-1 text-sm text-on-surface">
                    {came.map(nameOf).join(", ")}
                    <span className="text-on-surface-variant">
                      {" "}
                      ({came.length} of {family.members.length})
                    </span>
                  </p>
                )}
              </li>
            ))}
          </ul>

          {former.length > 0 && (
            <p className="text-xs text-on-surface-variant">
              Also present then, no longer in this Anbiyam: {former.map(nameOf).join(", ")}
            </p>
          )}

          {canRecord && (
            <Link
              href={`/gatherings/${anbiyamId}/${period}`}
              className="inline-block text-sm font-semibold underline"
              style={{ color: "var(--primary)" }}
            >
              Open the attendance sheet
            </Link>
          )}
        </div>
      )}
    </SlideOver>
  );
}
