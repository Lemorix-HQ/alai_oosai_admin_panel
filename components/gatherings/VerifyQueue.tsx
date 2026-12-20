"use client";

import { useState } from "react";
import SlideOver from "@/components/ui/SlideOver";
import FamilyAttendanceDialog from "@/components/gatherings/FamilyAttendanceDialog";
import { usePendingGatherings, useSendBackGathering, useVerifyGathering } from "@/hooks/useGatherings";
import { formatDate } from "@/lib/utils";
import { periodLabel } from "./period";
import { anbiyamName } from "./schedule";
import type { GatheringRow } from "@/src/types";

const btn = "min-h-[40px] px-3 rounded-lg border bg-surface-container-lowest text-xs font-semibold";

/**
 * Attendance that a head has saved and a priest must check. Shown only to
 * someone holding gathering.verify; renders nothing when the queue is empty.
 * The backend refuses to let anyone verify their own submission, and says so.
 */
export default function VerifyQueue() {
  const { data } = usePendingGatherings();
  const verify = useVerifyGathering();
  const sendBack = useSendBackGathering();
  const [looking, setLooking] = useState<GatheringRow | null>(null);
  const [returning, setReturning] = useState<GatheringRow | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const rows = data?.success ? data.data ?? [] : [];
  if (rows.length === 0) return null;

  async function accept(r: GatheringRow) {
    setError(null);
    const res = await verify.mutateAsync({ anbiyamId: r.anbiyam._id, period: r.period });
    if (!res.success) setError(res.message || "Could not verify.");
  }

  async function returnIt() {
    if (!returning || !reason.trim()) return;
    setError(null);
    const res = await sendBack.mutateAsync({
      anbiyamId: returning.anbiyam._id,
      period: returning.period,
      reason: reason.trim(),
    });
    if (res.success) {
      setReturning(null);
      setReason("");
    } else {
      setError(res.message || "Could not send back.");
    }
  }

  return (
    <section
      className="mb-5 rounded-xl border p-4"
      style={{ borderColor: "var(--warning)", backgroundColor: "var(--warning-container)" }}
      aria-label="Attendance to verify"
    >
      <h2 className="font-bold mb-1" style={{ color: "var(--primary)" }}>
        To verify ({rows.length})
      </h2>
      <p className="text-xs text-on-surface-variant mb-3">
        Saved by an Anbiyam head. It counts in the figures once you verify it.
      </p>
      {error && (
        <p role="alert" className="text-sm mb-2" style={{ color: "var(--on-error-container)" }}>
          {error}
        </p>
      )}
      <ul className="space-y-2">
        {rows.map((r) => (
          <li
            key={`${r.anbiyam._id}-${r.period}`}
            className="bg-surface-container-lowest rounded-lg border px-3 py-2.5 flex flex-wrap items-center gap-2"
            style={{ borderColor: "var(--outline-variant)" }}
          >
            <span className="min-w-0 flex-1 text-sm">
              <span className="font-mono font-semibold">{r.anbiyam.code}</span>{" "}
              <span className="text-on-surface-variant">{anbiyamName(r.anbiyam)}</span>
              <span className="block text-xs text-on-surface-variant">
                {periodLabel(r.period)}
                {r.meeting_date ? ` · met ${formatDate(r.meeting_date)}` : ""} · {r.present ?? 0} / {r.eligible ?? "—"}{" "}
                members
                {r.families_present !== null && r.families_total !== null
                  ? ` · ${r.families_present} / ${r.families_total} families`
                  : ""}
              </span>
            </span>
            <button type="button" className={btn} style={{ borderColor: "var(--outline-variant)" }} onClick={() => setLooking(r)}>
              Who came
            </button>
            <button
              type="button"
              className={btn}
              style={{ borderColor: "color-mix(in srgb, var(--error) 40%, transparent)", color: "var(--on-error-container)" }}
              onClick={() => setReturning(r)}
            >
              Send back
            </button>
            <button
              type="button"
              disabled={verify.isPending}
              className="min-h-[40px] px-4 rounded-lg text-xs font-bold disabled:opacity-50"
              style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
              onClick={() => accept(r)}
            >
              Verify
            </button>
          </li>
        ))}
      </ul>

      <FamilyAttendanceDialog
        key={looking ? `${looking.anbiyam._id}-${looking.period}` : "none"}
        anbiyamId={looking?.anbiyam._id ?? null}
        period={looking?.period ?? null}
        canRecord={false}
        onClose={() => setLooking(null)}
      />

      <SlideOver
        open={Boolean(returning)}
        title="Send attendance back"
        description={returning ? `${returning.anbiyam.code} · ${periodLabel(returning.period)}` : undefined}
        onClose={() => {
          setReturning(null);
          setReason("");
        }}
      >
        <label className="block text-sm font-medium text-on-surface">
          What needs correcting?
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={4}
            className="mt-1 w-full px-3 py-2.5 rounded-lg border bg-surface-container-lowest text-sm outline-none"
            style={{ borderColor: "var(--outline-variant)" }}
          />
        </label>
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            disabled={!reason.trim() || sendBack.isPending}
            onClick={returnIt}
            className="px-5 py-2.5 rounded-lg text-sm font-bold disabled:opacity-50"
            style={{ backgroundColor: "var(--on-error-container)", color: "var(--on-primary)" }}
          >
            {sendBack.isPending ? "Sending…" : "Send back"}
          </button>
        </div>
      </SlideOver>
    </section>
  );
}
