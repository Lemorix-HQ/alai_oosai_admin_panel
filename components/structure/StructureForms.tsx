"use client";

import { useState } from "react";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import { useSetMeetingSchedule } from "@/hooks/useGatherings";
import { Field, FormActions, Select, TamilTextInput, TextInput } from "@/components/ui/Field";
import {
  useCreateAnbiyam,
  useCreateMandalam,
  useCreateSubstation,
  useUpdateAnbiyam,
  useUpdateMandalam,
  useUpdateSubstation,
} from "@/hooks/useStructure";
import type { Anbiyam, Mandalam, MeetingSchedule, Substation, WeekOfMonth } from "@/src/types";

const WEEK_OPTIONS: { value: WeekOfMonth; label: string }[] = [
  { value: 1, label: "1st" },
  { value: 2, label: "2nd" },
  { value: 3, label: "3rd" },
  { value: 4, label: "4th" },
  { value: -1, label: "Last" },
];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function scheduleLabel(s?: MeetingSchedule | null) {
  if (!s) return "No fixed day";
  const week = WEEK_OPTIONS.find((w) => w.value === s.week_of_month)?.label ?? "";
  // Same wording as the API's `meeting_day`: "1st Monday, 18:30".
  return `${week} ${WEEKDAYS[s.weekday] ?? ""}${s.time ? `, ${s.time}` : ""}`;
}

export function MandalamForm({
  initial,
  substations,
  onDone,
}: {
  initial?: Mandalam;
  substations: Substation[];
  onDone: () => void;
}) {
  const create = useCreateMandalam();
  const update = useUpdateMandalam();
  const [error, setError] = useState<string | null>(null);
  const [v, setV] = useState({
    name: initial?.name ?? "",
    code: initial?.code ?? "",
    name_ta: initial?.name_ta ?? "",
    patron_saint: initial?.patron_saint ?? "",
    substation_id: initial?.substation_id ?? "",
    sequence: initial?.sequence ? String(initial.sequence) : "",
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!v.name.trim() || !v.code.trim()) return setError("Name and code are both required.");

    const payload = {
      name: v.name.trim(),
      code: v.code.trim().toUpperCase(),
      name_ta: v.name_ta.trim() || undefined,
      patron_saint: v.patron_saint.trim() || undefined,
      substation_id: v.substation_id || undefined,
      sequence: v.sequence ? Number(v.sequence) : undefined,
    };
    const res = initial
      ? await update.mutateAsync({ id: initial._id, payload })
      : await create.mutateAsync(payload);
    if (!res.success) setError(res.message);
    else onDone();
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Name" lang="english" required>
        <TextInput value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} placeholder="Mandalam 3" />
      </Field>
      <Field label="Code" required>
        <TextInput
          value={v.code}
          onChange={(e) => setV({ ...v, code: e.target.value })}
          placeholder="M3"
          style={{ textTransform: "uppercase" }}
        />
      </Field>
      <Field label="Name in Tamil" lang="tamil">
        <TamilTextInput value={v.name_ta} onChange={(e) => setV({ ...v, name_ta: e.target.value })} />
      </Field>
      <Field label="Patron saint" lang="tamil">
        <TamilTextInput value={v.patron_saint} onChange={(e) => setV({ ...v, patron_saint: e.target.value })} />
      </Field>
      {substations.length > 0 && (
        <Field label="Substation" hint="Leave blank if this zone sits directly under the parish.">
          <Select value={v.substation_id} onChange={(e) => setV({ ...v, substation_id: e.target.value })}>
            <option value="">None</option>
            {substations.map((s) => (
              <option key={s._id} value={s._id}>
                {s.code} — {s.name}
              </option>
            ))}
          </Select>
        </Field>
      )}
      <Field label="Display order">
        <TextInput
          type="number"
          min={1}
          value={v.sequence}
          onChange={(e) => setV({ ...v, sequence: e.target.value })}
        />
      </Field>
      <FormActions
        submitting={create.isPending || update.isPending}
        submitLabel={initial ? "Save Mandalam" : "Create Mandalam"}
        error={error}
        onCancel={onDone}
      />
    </form>
  );
}

export function AnbiyamForm({
  initial,
  mandalams,
  onDone,
}: {
  initial?: Anbiyam;
  mandalams: Mandalam[];
  onDone: () => void;
}) {
  const create = useCreateAnbiyam();
  const update = useUpdateAnbiyam();
  const setSchedule = useSetMeetingSchedule();
  const { can } = useSession();
  const canSchedule = can(P.gathering.schedule);
  const [error, setError] = useState<string | null>(null);
  // Empty week = "No fixed day".
  const [sched, setSched] = useState({
    week: initial?.meeting_schedule ? String(initial.meeting_schedule.week_of_month) : "",
    weekday: initial?.meeting_schedule ? String(initial.meeting_schedule.weekday) : "",
    time: initial?.meeting_schedule?.time ?? "",
  });
  const [v, setV] = useState({
    code: initial?.code ?? "",
    name: initial?.name ?? "",
    name_ta: initial?.name_ta ?? "",
    mandalam_id: (initial?.mandalam_id as string) ?? "",
    patron_saint: initial?.patron_saint ?? "",
    meeting_place: initial?.meeting_place ?? "",
    sequence: initial?.sequence ? String(initial.sequence) : "",
  });

  // The code is part of every family_code issued under this Anbiyam, so once
  // families exist the API refuses to change it. Saying so up front is kinder
  // than letting the save fail.
  const codeLocked = Boolean(initial && (initial.family_count ?? 0) > 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!v.code.trim()) return setError("Code is required — it is the prefix of every family code here.");

    let schedule: MeetingSchedule | null = null;
    if (sched.week !== "" || sched.weekday !== "") {
      if (sched.week === "" || sched.weekday === "") return setError("Pick both the week and the day, or choose No fixed day.");
      const time = sched.time.trim();
      if (time && !TIME_RE.test(time)) return setError("Time must be 24-hour HH:mm, for example 18:30.");
      schedule = {
        week_of_month: Number(sched.week) as WeekOfMonth,
        weekday: Number(sched.weekday),
        ...(time ? { time } : {}),
      };
    }
    const before = initial?.meeting_schedule ?? null;
    const scheduleChanged =
      (before?.week_of_month ?? null) !== (schedule?.week_of_month ?? null) ||
      (before?.weekday ?? null) !== (schedule?.weekday ?? null) ||
      (before?.time ?? "") !== (schedule?.time ?? "");

    const payload = {
      code: v.code.trim().toUpperCase(),
      name: v.name.trim() || undefined,
      name_ta: v.name_ta.trim() || undefined,
      mandalam_id: v.mandalam_id || undefined,
      patron_saint: v.patron_saint.trim() || undefined,
      meeting_place: v.meeting_place.trim() || undefined,
      sequence: v.sequence ? Number(v.sequence) : undefined,
    };
    const res = initial
      ? await update.mutateAsync({ id: initial._id, payload })
      : await create.mutateAsync(payload);
    if (!res.success) return setError(res.message);

    // The schedule has its own route and permission. For a new Anbiyam it can
    // only be set once the id exists.
    if (canSchedule && scheduleChanged) {
      const anbiyamId = initial?._id ?? (res.data as Anbiyam | undefined)?._id;
      if (anbiyamId) {
        const sres = await setSchedule.mutateAsync({ anbiyamId, schedule });
        if (!sres.success) return setError(`Anbiyam saved, but the meeting day was not: ${sres.message}`);
      }
    }
    onDone();
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field
        label="Code"
        required
        hint={
          codeLocked
            ? `Locked — ${initial?.family_count} families already carry it in their family code.`
            : 'Becomes the prefix of every family code here, e.g. "ASS-17".'
        }
      >
        <TextInput
          value={v.code}
          disabled={codeLocked}
          onChange={(e) => setV({ ...v, code: e.target.value })}
          placeholder="ASS"
          style={{ textTransform: "uppercase" }}
        />
      </Field>
      <Field label="Name" lang="english">
        <TextInput value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
      </Field>
      <Field label="Name in Tamil" lang="tamil">
        <TamilTextInput value={v.name_ta} onChange={(e) => setV({ ...v, name_ta: e.target.value })} />
      </Field>
      <Field label="Mandalam" hint="Small parishes skip the zone level entirely.">
        <Select value={v.mandalam_id} onChange={(e) => setV({ ...v, mandalam_id: e.target.value })}>
          <option value="">Unassigned</option>
          {mandalams.map((m) => (
            <option key={m._id} value={m._id}>
              {m.code} — {m.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Patron saint" lang="tamil">
        <TamilTextInput value={v.patron_saint} onChange={(e) => setV({ ...v, patron_saint: e.target.value })} />
      </Field>
      <Field label="Meeting day" hint={canSchedule ? undefined : "You can view the schedule but not change it."}>
        {canSchedule ? (
          <div className="grid grid-cols-3 gap-3">
            <Select
              aria-label="Week of month"
              value={sched.week}
              onChange={(e) => {
                const week = e.target.value;
                // "No fixed day" clears the whole rule.
                setSched(week === "" ? { week: "", weekday: "", time: "" } : { ...sched, week });
              }}
            >
              <option value="">No fixed day</option>
              {WEEK_OPTIONS.map((w) => (
                <option key={w.value} value={w.value}>
                  {w.label}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Day of week"
              value={sched.weekday}
              disabled={sched.week === ""}
              onChange={(e) => setSched({ ...sched, weekday: e.target.value })}
            >
              <option value="">Day</option>
              {WEEKDAYS.map((d, i) => (
                <option key={d} value={i}>
                  {d}
                </option>
              ))}
            </Select>
            <TextInput
              aria-label="Meeting time, 24-hour HH:mm"
              value={sched.time}
              disabled={sched.week === ""}
              onChange={(e) => setSched({ ...sched, time: e.target.value })}
              placeholder="18:30"
              maxLength={5}
            />
          </div>
        ) : (
          <TextInput value={scheduleLabel(initial?.meeting_schedule)} readOnly disabled />
        )}
      </Field>
      <Field label="Display order">
        <TextInput
          type="number"
          min={1}
          value={v.sequence}
          onChange={(e) => setV({ ...v, sequence: e.target.value })}
        />
      </Field>
      <Field label="Meeting place" lang="tamil">
        <TamilTextInput value={v.meeting_place} onChange={(e) => setV({ ...v, meeting_place: e.target.value })} />
      </Field>
      <FormActions
        submitting={create.isPending || update.isPending || setSchedule.isPending}
        submitLabel={initial ? "Save Anbiyam" : "Create Anbiyam"}
        error={error}
        onCancel={onDone}
      />
    </form>
  );
}

export function SubstationForm({ initial, onDone }: { initial?: Substation; onDone: () => void }) {
  const create = useCreateSubstation();
  const update = useUpdateSubstation();
  const [error, setError] = useState<string | null>(null);
  const [v, setV] = useState({
    name: initial?.name ?? "",
    code: initial?.code ?? "",
    name_ta: initial?.name_ta ?? "",
    patron_saint: initial?.patron_saint ?? "",
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!v.name.trim() || !v.code.trim()) return setError("Name and code are both required.");

    const payload = {
      name: v.name.trim(),
      code: v.code.trim().toUpperCase(),
      name_ta: v.name_ta.trim() || undefined,
      patron_saint: v.patron_saint.trim() || undefined,
    };
    const res = initial
      ? await update.mutateAsync({ id: initial._id, payload })
      : await create.mutateAsync(payload);
    if (!res.success) setError(res.message);
    else onDone();
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Name" lang="english" required>
        <TextInput value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
      </Field>
      <Field label="Code" required>
        <TextInput
          value={v.code}
          onChange={(e) => setV({ ...v, code: e.target.value })}
          style={{ textTransform: "uppercase" }}
        />
      </Field>
      <Field label="Name in Tamil" lang="tamil">
        <TamilTextInput value={v.name_ta} onChange={(e) => setV({ ...v, name_ta: e.target.value })} />
      </Field>
      <Field label="Patron saint" lang="tamil">
        <TamilTextInput value={v.patron_saint} onChange={(e) => setV({ ...v, patron_saint: e.target.value })} />
      </Field>
      <FormActions
        submitting={create.isPending || update.isPending}
        submitLabel={initial ? "Save substation" : "Create substation"}
        error={error}
        onCancel={onDone}
      />
    </form>
  );
}
