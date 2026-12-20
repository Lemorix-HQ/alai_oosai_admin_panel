"use client";

import { useState } from "react";
import DateInput from "@/components/ui/DateInput";
import SlideOver from "@/components/ui/SlideOver";
import { useReschedule } from "@/hooks/useGatherings";
import { anbiyamName } from "./schedule";
import type { GatheringRow } from "@/src/types";

/** Last day of a 'YYYY-MM' period, as ISO. */
function monthBounds(period: string) {
  const [y, m] = period.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return {
    min: `${period}-01`,
    max: `${period}-${String(last).padStart(2, "0")}`,
  };
}

/**
 * Move or cancel one Anbiyam's gathering for a month. The backend decides what
 * is allowed (inside the month, not on a held gathering); its message is shown
 * as it comes.
 */
export default function RescheduleDialog({
  row,
  mode,
  onClose,
}: {
  row: GatheringRow | null;
  mode: "move" | "cancel";
  onClose: () => void;
}) {
  const reschedule = useReschedule();
  const [date, setDate] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!row) return null;
  const { min, max } = monthBounds(row.period);
  const move = mode === "move";
  const ready = move ? Boolean(date) : reason.trim().length > 0;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!row || !ready) return;
    setError(null);
    const res = await reschedule.mutateAsync({
      anbiyamId: row.anbiyam._id,
      period: row.period,
      payload: move
        ? { action: "move", meeting_date: date }
        : { action: "cancel", cancel_reason: reason.trim() },
    });
    if (res.success) onClose();
    else setError(res.message || "Could not update the gathering.");
  }

  return (
    <SlideOver
      open
      title={move ? "Move gathering" : "Cancel gathering"}
      description={`${row.anbiyam.code} · ${anbiyamName(row.anbiyam)}`}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        {move ? (
          <label className="block text-sm font-medium text-on-surface">
            New date
            <div className="mt-1">
              <DateInput
                value={date}
                onValueChange={setDate}
                min={min}
                max={max}
                className="w-full px-3 py-2.5 rounded-lg border bg-surface-container-lowest text-sm outline-none"
                style={{ borderColor: "var(--outline-variant)" }}
              />
            </div>
          </label>
        ) : (
          <label className="block text-sm font-medium text-on-surface">
            Reason
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              className="mt-1 w-full px-3 py-2.5 rounded-lg border bg-surface-container-lowest text-sm outline-none"
              style={{ borderColor: "var(--outline-variant)" }}
            />
          </label>
        )}

        {error && (
          <p role="alert" className="text-sm" style={{ color: "var(--on-error-container)" }}>
            {error}
          </p>
        )}

        <div className="flex gap-2 justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-lg border bg-surface-container-lowest text-sm font-medium"
            style={{ borderColor: "var(--outline-variant)" }}
          >
            Close
          </button>
          <button
            type="submit"
            disabled={!ready || reschedule.isPending}
            className="px-5 py-2.5 rounded-lg text-sm font-bold disabled:opacity-50"
            style={
              move
                ? { backgroundColor: "var(--primary)", color: "var(--on-primary)" }
                : { backgroundColor: "var(--on-error-container)", color: "var(--on-primary)" }
            }
          >
            {reschedule.isPending
              ? "Saving…"
              : move
                ? "Move"
                : "Cancel gathering"}
          </button>
        </div>
      </form>
    </SlideOver>
  );
}
