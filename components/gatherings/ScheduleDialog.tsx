"use client";

import { useState } from "react";
import SlideOver from "@/components/ui/SlideOver";
import { Select, TextInput } from "@/components/ui/Field";
import { useSetMeetingSchedule } from "@/hooks/useGatherings";
import { TIME_RE, WEEKDAYS, WEEK_OPTIONS, anbiyamName } from "./schedule";
import type { GatheringRow, WeekOfMonth } from "@/src/types";

/**
 * Sets when an unscheduled Anbiyam gathers each month — the same rule the
 * Anbiyam form on Structure edits, reachable from where the gap shows.
 */
export default function ScheduleDialog({
  row,
  onClose,
}: {
  row: GatheringRow | null;
  onClose: () => void;
}) {
  const setSchedule = useSetMeetingSchedule();
  const [week, setWeek] = useState("");
  const [weekday, setWeekday] = useState("");
  const [time, setTime] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!row) return null;
  const ready = week !== "" && weekday !== "";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!row || !ready) return;
    const t = time.trim();
    if (t && !TIME_RE.test(t)) return setError("Time must be 24-hour HH:mm, for example 18:30.");
    setError(null);
    const res = await setSchedule.mutateAsync({
      anbiyamId: row.anbiyam._id,
      schedule: {
        week_of_month: Number(week) as WeekOfMonth,
        weekday: Number(weekday),
        ...(t ? { time: t } : {}),
      },
    });
    if (res.success) onClose();
    else setError(res.message || "Could not set the meeting day.");
  }

  return (
    <SlideOver
      open
      title="Schedule gatherings"
      description={`${row.anbiyam.code} · ${anbiyamName(row.anbiyam)}`}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-on-surface-variant">
          The Anbiyam meets on this day every month.
        </p>
        <div className="grid grid-cols-3 gap-3">
          <label className="block text-sm font-medium text-on-surface">
            Week
            <Select aria-label="Week of month" value={week} onChange={(e) => setWeek(e.target.value)} className="mt-1">
              <option value="">Week</option>
              {WEEK_OPTIONS.map((w) => (
                <option key={w.value} value={w.value}>
                  {w.label}
                </option>
              ))}
            </Select>
          </label>
          <label className="block text-sm font-medium text-on-surface">
            Day
            <Select aria-label="Day of week" value={weekday} onChange={(e) => setWeekday(e.target.value)} className="mt-1">
              <option value="">Day</option>
              {WEEKDAYS.map((d, i) => (
                <option key={d} value={i}>
                  {d}
                </option>
              ))}
            </Select>
          </label>
          <label className="block text-sm font-medium text-on-surface">
            Time
            <TextInput
              aria-label="Meeting time, 24-hour HH:mm"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              placeholder="18:30"
              maxLength={5}
              className="mt-1"
            />
          </label>
        </div>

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
            disabled={!ready || setSchedule.isPending}
            className="px-5 py-2.5 rounded-lg text-sm font-bold disabled:opacity-50"
            style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
          >
            {setSchedule.isPending ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </SlideOver>
  );
}
