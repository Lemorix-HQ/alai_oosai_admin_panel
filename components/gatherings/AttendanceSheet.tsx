"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import DateInput from "@/components/ui/DateInput";
import EmptyState from "@/components/ui/EmptyState";
import SearchInput from "@/components/ui/SearchInput";
import FamilyCard, { type RosterFamily } from "@/components/gatherings/FamilyCard";
import RescheduleDialog from "@/components/gatherings/RescheduleDialog";
import { memberName } from "@/components/gatherings/memberName";
import { useRecordAttendance } from "@/hooks/useGatherings";
import type { GatheringRoster } from "@/src/types";

/** Today in Asia/Kolkata as 'YYYY-MM-DD' — the backend's notion of today. */
function todayIst(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** Last day of a 'YYYY-MM' period, as ISO. */
function lastDay(period: string): string {
  const [y, m] = period.split("-").map(Number);
  return `${period}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, "0")}`;
}

function sameSet(a: ReadonlySet<string>, b: ReadonlySet<string>) {
  if (a.size !== b.size) return false;
  for (const v of a) if (!b.has(v)) return false;
  return true;
}

const btn = "min-h-[44px] px-4 rounded-lg border bg-surface-container-lowest text-sm font-semibold";

/**
 * The sheet an Anbiyam head ticks at the gathering, on a phone.
 *
 * Date and ticks are held as overrides on top of the roster (`null` = not
 * touched), so a refetch — after a Move, say — flows through to anything the
 * user has not changed, without an effect copying props into state.
 *
 * Save sends the whole record, because PUT replaces it: the date, every ticked
 * member, and the host family and notes the roster already carries.
 */
export default function AttendanceSheet({
  roster,
  canRecord,
  canVerify,
  canSchedule,
}: {
  roster: GatheringRoster;
  canRecord: boolean;
  canVerify: boolean;
  canSchedule: boolean;
}) {
  const router = useRouter();
  const record = useRecordAttendance();
  const { row } = roster;
  const backHref = `/gatherings?period=${row.period}`;
  // Someone who cannot verify may not touch a held month once it is awaiting a
  // priest or verified; only a month sent back is theirs to correct and resubmit.
  const held = row.status === "held";
  const locked = held && !canVerify && row.verification !== "sent_back";
  const readOnly = !canRecord || locked;

  const initialDate = (row.meeting_date ?? row.scheduled_date ?? "").slice(0, 10);
  // People recorded at a held gathering who have since left the Anbiyam. They
  // cannot be ticked here, but a re-save must carry them or history changes.
  const former = roster.former_attendees ?? [];
  const initialPresent = useMemo(
    () =>
      new Set(roster.families.flatMap((f) => f.members.filter((m) => m.present).map((m) => m._id))),
    [roster],
  );

  const [dateOverride, setDateOverride] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string> | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [dialog, setDialog] = useState<"move" | "cancel" | null>(null);

  const date = dateOverride ?? initialDate;
  const present = picked ?? initialPresent;
  const dirty =
    !saved &&
    ((dateOverride !== null && dateOverride !== initialDate) ||
      (picked !== null && !sameSet(picked, initialPresent)));

  // Leaving the tab or reloading with unsaved ticks asks first. In-app links
  // other than Back are not intercepted.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const total = roster.families.reduce((n, f) => n + f.members.length, 0);
  const presentCount = present.size + former.length;
  // A held month keeps the roll it was first saved against; the backend does too.
  const outOf = row.status === "held" && row.eligible != null ? row.eligible : total;
  const today = todayIst();

  const dateProblem = !date
    ? "Enter the date the gathering met."
    : !date.startsWith(`${row.period}-`)
      ? "The date must fall in this month."
      : date > today
        ? "This date is still ahead — attendance can be saved on or after the day."
        : null;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const families = [...roster.families].sort((a, b) => a.serial_in_anbiyam - b.serial_in_anbiyam);
    if (!q) return families.map((f) => ({ family: f, members: f.members }));
    const hit = (s?: string | null) => (s ?? "").toLowerCase().includes(q);
    return families.flatMap((f) => {
      if (hit(f.family_code)) return [{ family: f, members: f.members }];
      const members = f.members.filter((m) => hit(m.name) || hit(m.name_ta));
      return members.length ? [{ family: f, members }] : [];
    });
  }, [roster.families, query]);

  function toggle(id: string) {
    const next = new Set(present);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setPicked(next);
  }

  function toggleAll(family: RosterFamily, on: boolean) {
    const next = new Set(present);
    for (const m of family.members) {
      if (on) next.add(m._id);
      else next.delete(m._id);
    }
    setPicked(next);
  }

  async function save() {
    if (readOnly || dateProblem) return;
    setError(null);
    const res = await record.mutateAsync({
      anbiyamId: row.anbiyam._id,
      period: row.period,
      payload: {
        meeting_date: date,
        attendee_ids: [...present, ...former.map((m) => m._id)],
        ...(roster.host_family_id ? { host_family_id: roster.host_family_id } : {}),
        ...(roster.notes ? { notes: roster.notes } : {}),
      },
    });
    if (!res.success) {
      setError(res.message || "Could not save attendance.");
      return;
    }
    setSaved(true);
    setTimeout(() => router.push(backHref), 900);
  }

  return (
    <div className="pb-4">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {dirty ? (
          <ConfirmDialog
            trigger={
              <button type="button" className={btn} style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}>
                ← Back
              </button>
            }
            title="Discard changes?"
            message="The ticks and date on this sheet have not been saved."
            confirmLabel="Discard"
            onConfirm={() => router.push(backHref)}
          />
        ) : (
          <Link
            href={backHref}
            className={`${btn} inline-flex items-center`}
            style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}
          >
            ← Back
          </Link>
        )}
        {canSchedule && row.status !== "held" && (
          <span className="ml-auto flex gap-2">
            <button
              type="button"
              className={btn}
              style={{ borderColor: "var(--outline-variant)" }}
              onClick={() => setDialog("move")}
            >
              Move
            </button>
            {row.status !== "cancelled" && (
              <button
                type="button"
                className={btn}
                style={{ borderColor: "color-mix(in srgb, var(--error) 40%, transparent)", color: "var(--on-error-container)" }}
                onClick={() => setDialog("cancel")}
              >
                Cancel
              </button>
            )}
          </span>
        )}
      </div>

      {held && row.verification === "pending" && (
        <p
          role="status"
          className="mb-3 rounded-lg px-3 py-2 text-sm"
          style={{ backgroundColor: "var(--warning-container)", color: "var(--on-warning-container)", border: "1px solid var(--warning)" }}
        >
          {canVerify
            ? "Saved by an Anbiyam head and awaiting verification. Saving here verifies it."
            : "Waiting for a priest to verify this attendance. It can't be edited until then."}
        </p>
      )}
      {held && row.verification === "sent_back" && (
        <p
          role="alert"
          className="mb-3 rounded-lg px-3 py-2 text-sm"
          style={{ backgroundColor: "var(--error-container)", color: "var(--on-error-container)", border: "1px solid color-mix(in srgb, var(--error) 40%, transparent)" }}
        >
          Sent back for correction{roster.send_back_reason ? `: ${roster.send_back_reason}` : "."} Fix it and save to
          send it again.
        </p>
      )}
      {locked && row.verification === "verified" && (
        <p className="mb-3 text-xs text-on-surface-variant">Verified. Ask a priest if it needs changing.</p>
      )}

      <label className="block mb-3 text-sm font-medium text-on-surface">
        Date of the gathering
        <div className="mt-1">
          <DateInput
            value={date}
            onValueChange={setDateOverride}
            min={`${row.period}-01`}
            max={lastDay(row.period)}
            disabled={readOnly}
            className="w-full min-h-[44px] px-3 py-2.5 rounded-lg border bg-surface-container-lowest text-sm outline-none"
            style={{ borderColor: "var(--outline-variant)" }}
          />
        </div>
      </label>

      <div className="mb-4">
        <SearchInput
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name or family code…"
          aria-label="Search name or family code"
        />
      </div>

      {total === 0 ? (
        <EmptyState icon="groups" title="No members" description="This Anbiyam has no active members to mark." />
      ) : visible.length === 0 ? (
        <EmptyState icon="search_off" title="No match" description="Nobody here matches that search." />
      ) : (
        <div className="space-y-3">
          {visible.map(({ family, members }) => (
            <FamilyCard
              key={family._id}
              family={family}
              members={members}
              present={present}
              readOnly={readOnly}
              onToggle={toggle}
              onToggleAll={toggleAll}
            />
          ))}
        </div>
      )}

      {former.length > 0 && (
        <p className="mt-4 text-xs text-on-surface-variant">
          Also present then, no longer in this Anbiyam:{" "}
          {former
            .map((m) => {
              const { primary, secondary } = memberName(m);
              return secondary ? `${primary} (${secondary})` : primary || "Unknown member";
            })
            .join(", ")}
        </p>
      )}

      <div
        className="sticky bottom-0 -mx-4 sm:mx-0 mt-4 px-4 py-3 border-t bg-surface-container-lowest sm:rounded-xl sm:border shadow-[0_-4px_12px_var(--shadow-tint)]"
        style={{ borderColor: "var(--outline-variant)" }}
      >
        {canRecord && !locked && dateProblem && (
          <p className="text-xs mb-2" style={{ color: "var(--on-warning-container)" }}>
            {dateProblem}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm mb-2" style={{ color: "var(--on-error-container)" }}>
            {error}
          </p>
        )}
        <div className="flex items-center gap-3">
          <span className="font-bold tabular-nums" style={{ color: "var(--primary)" }}>
            Present {presentCount} / {outOf}
          </span>
          {canRecord && !locked ? (
            <button
              type="button"
              onClick={save}
              disabled={Boolean(dateProblem) || record.isPending || saved}
              className="ml-auto min-h-[44px] px-6 rounded-lg text-sm font-bold disabled:opacity-50"
              style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
            >
              {record.isPending
                ? "Saving…"
                : saved
                  ? "Saved"
                  : canVerify
                    ? "Save"
                    : "Save for verification"}
            </button>
          ) : (
            <span className="ml-auto text-xs text-on-surface-variant">View only</span>
          )}
        </div>
      </div>

      {saved && (
        <div
          role="status"
          className="fixed left-1/2 -translate-x-1/2 bottom-24 z-[70] px-4 py-2.5 rounded-lg text-sm font-semibold shadow-lg"
          style={{ backgroundColor: "var(--on-success-container)", color: "var(--on-primary)" }}
        >
          {canVerify ? "Attendance saved" : "Attendance saved — sent for verification"}
        </div>
      )}

      <RescheduleDialog key={dialog ?? "closed"} row={dialog ? row : null} mode={dialog ?? "move"} onClose={() => setDialog(null)} />
    </div>
  );
}
