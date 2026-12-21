"use client";

import { useState } from "react";
import Bi from "@/components/liturgy/Bi";
import { FormError, TIME_RE } from "@/components/liturgy/shared";
import { useChurches } from "@/hooks/useChurches";
import {
  useAddExtraMass, useCancelMass, useMoveMass, useRetireExtraMass, useUpdateScheduleDay,
} from "@/hooks/useSundayPack";
import type { Leader, ScheduleDayView, ScheduleRow } from "@/src/types/sunday";
import { usePrintTime } from "@/hooks/useSundayPack";
import { dashDate } from "./format";
import LeaderField from "./LeaderField";

const BOOKED = /intentions are booked/i;
const newKey = () => `add:${typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Date.now().toString(36)}`;

/** The week's Mass schedule, day by day: title, rows, leaders; Mass rows change the real timetable. */
export default function ScheduleEditor({ days, locked }: { days: ScheduleDayView[]; locked: boolean }) {
  return (
    <div className="space-y-4">
      {locked && (
        <p className="no-print text-sm px-3 py-2 rounded-lg" style={{ backgroundColor: "var(--surface-container)" }}>
          இறுதி செய்யப்பட்டது — மாற்ற மீண்டும் திறக்கவும். / Finalised — reopen to edit.
        </p>
      )}
      {/* Keyed on what the inputs show, so a refetch with new values refreshes them. */}
      {days.map((d) => <DayBlock key={`${d.date}:${d.stored.title_ta ?? ""}`} day={d} locked={locked} />)}
    </div>
  );
}

function DayBlock({ day, locked: packLocked }: { day: ScheduleDayView; locked: boolean }) {
  // Locked by this pack being final, or by the finalised schedule of the week before (the shared Sunday).
  const locked = packLocked || Boolean(day.locked_by);
  const lockedBy = day.locked_by ? `${day.locked_by.slice(8, 10)}/${day.locked_by.slice(5, 7)}/${day.locked_by.slice(0, 4)}` : null;
  const save = useUpdateScheduleDay();
  const [title, setTitle] = useState(day.stored.title_ta ?? "");
  const [error, setError] = useState<string | null>(null);

  async function patch(payload: Parameters<typeof save.mutateAsync>[0]["payload"]) {
    setError(null);
    const res = await save.mutateAsync({ date: day.date, payload });
    if (!res.success) setError(res.message || "சேமிக்க இயலவில்லை / Could not save");
  }

  /** One row's edit, merged on the server into that row alone, so quick edits never overwrite each other. */
  function editRow(key: string, change: { text_ta?: string; leader?: Leader | null }) {
    const added = day.stored.added_rows.find((a) => a.key === key);
    if (added) return patch({ update_added_row: { ...added, ...change } });
    const label = day.rows.find((r) => r.key === key)?.text_ta;
    return patch({ row_edit: { key, ...change, ...(label ? { label } : {}) } });
  }

  return (
    <section className="bg-surface-container-lowest rounded-xl shadow-sm">
      <header className="flex flex-wrap items-center gap-3 px-4 py-3 border-b" style={{ borderColor: "var(--outline-variant)" }}>
        <h3 className="font-bold w-40" style={{ color: "var(--primary)" }}>{dashDate(day.date)} {day.weekday_ta}</h3>
        <input
          className="flex-1 min-w-[14rem] border rounded-md px-2 py-1 text-sm"
          style={{ borderColor: "var(--outline-variant)" }}
          value={title}
          disabled={locked}
          placeholder={day.title_computed ?? "நாளின் தலைப்பு / Day title"}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => { if ((day.stored.title_ta ?? "") !== title.trim()) patch({ title_ta: title.trim() || null }); }}
          aria-label="நாளின் தலைப்பு / Day title"
        />
      </header>
      {lockedBy && !packLocked && (
        <p className="no-print text-xs px-4 py-2" style={{ backgroundColor: "var(--surface-container)", color: "var(--on-surface-variant)" }}>
          🔒 {lockedBy} இறுதி அட்டவணையில் உள்ளது — மாற்ற அதை மீண்டும் திறக்கவும் / On the finalised {lockedBy} schedule — reopen it to change
        </p>
      )}
      <FormError message={error} />
      <ul className="divide-y" style={{ borderColor: "var(--outline-variant)" }}>
        {day.rows.map((r) => <Row key={`${r.key}:${r.text_ta}`} day={day} row={r} locked={locked} onEdit={editRow} onPatch={patch} />)}
        {day.rows.length === 0 && <li className="px-4 py-3 text-sm text-on-surface-variant">நிகழ்வு இல்லை / Nothing on this day</li>}
      </ul>
      {!locked && <AddRow day={day} onPatch={patch} />}
    </section>
  );
}

function Row({
  day, row, locked, onEdit, onPatch,
}: {
  day: ScheduleDayView;
  row: ScheduleRow;
  locked: boolean;
  onEdit: (key: string, change: { text_ta?: string; leader?: Leader | null }) => Promise<void>;
  onPatch: (p: { remove_key?: string; remove_added_key?: string; label?: string }) => Promise<void>;
}) {
  const printTime = usePrintTime();
  const cancel = useCancelMass();
  const move = useMoveMass();
  const retire = useRetireExtraMass();
  const churches = (useChurches().data?.data ?? []).filter((c) => c.status === "active");
  const [text, setText] = useState(row.text_ta);
  const [moving, setMoving] = useState(false);
  const [newTime, setNewTime] = useState(row.time ?? "");
  const [newChurch, setNewChurch] = useState(row.church_id ?? "");
  const [error, setError] = useState<string | null>(null);
  const isMass = row.row_type !== "note";

  async function cancelThisWeek() {
    setError(null);
    if (!row.slot_id) return;
    let res = await cancel.mutateAsync({ date: day.date, slot_id: row.slot_id });
    if (!res.success && BOOKED.test(res.message ?? "")) {
      if (!window.confirm(res.message)) return;
      res = await cancel.mutateAsync({ date: day.date, slot_id: row.slot_id, confirm: true });
    }
    if (!res.success) setError(res.message || "ரத்து செய்ய இயலவில்லை / Could not cancel");
  }

  async function submitMove() {
    setError(null);
    if (!TIME_RE.test(newTime)) { setError("24 மணி HH:mm / 24-hour HH:mm"); return; }
    const res = await move.mutateAsync({
      date: day.date, time: newTime, substation_id: newChurch || null,
      ...(row.slot_id ? { slot_id: row.slot_id } : { exception_id: row.exception_id }),
    });
    if (!res.success) setError(res.message || "மாற்ற இயலவில்லை / Could not move");
    else setMoving(false);
  }

  async function removeRow() {
    setError(null);
    if (row.source === "manual") return onPatch({ remove_added_key: row.key });
    if (row.source === "exception" && row.exception_id) {
      if (!window.confirm("இந்தக் கூடுதல் திருப்பலியை நீக்கவா? / Remove this extra Mass?")) return;
      let res = await retire.mutateAsync({ id: row.exception_id });
      // Intentions are booked on it: the server gives the count and asks again.
      if (!res.success && /intentions are booked/i.test(res.message ?? "") && window.confirm(res.message)) {
        res = await retire.mutateAsync({ id: row.exception_id, confirm: true });
      }
      if (!res.success) setError(res.message);
      return;
    }
    return onPatch({ remove_key: row.key, label: row.text_ta });
  }

  return (
    <li className="px-4 py-2.5">
      <div className="flex flex-wrap items-start gap-3">
        <span className="w-24 text-sm font-semibold pt-1">{printTime(row.time)}</span>
        <input
          className="flex-1 min-w-[12rem] border rounded-md px-2 py-1 text-sm"
          style={{ borderColor: "var(--outline-variant)" }}
          value={text}
          disabled={locked}
          onChange={(e) => setText(e.target.value)}
          onBlur={() => { if (text.trim() && text.trim() !== row.text_ta) onEdit(row.key, { text_ta: text.trim() }); }}
          aria-label="வரி / Row text"
        />
        <LeaderField value={row.leader} disabled={locked} onChange={(l) => onEdit(row.key, { leader: l })} />
        {!locked && (
          <div className="flex flex-wrap gap-2 text-xs font-semibold pt-1">
            {isMass && (
              <button type="button" className="underline" onClick={() => setMoving((m) => !m)}>
                <Bi ta="நேரம் / இடம் மாற்று" en="Change time/place" />
              </button>
            )}
            {isMass && row.source === "slot" ? (
              <button type="button" className="underline text-on-error-container" disabled={cancel.isPending} onClick={cancelThisWeek}>
                <Bi ta="இந்த வாரம் ரத்து" en="Cancel this week" />
              </button>
            ) : (
              <button type="button" className="underline text-on-error-container" onClick={removeRow}>
                <Bi ta="நீக்கு" en="Remove" />
              </button>
            )}
          </div>
        )}
      </div>
      {moving && !locked && (
        <div className="flex flex-wrap items-center gap-2 mt-2 ml-24">
          <input className="w-20 border rounded-md px-2 py-1 text-sm" style={{ borderColor: "var(--outline-variant)" }} value={newTime} onChange={(e) => setNewTime(e.target.value)} placeholder="07:00" aria-label="புதிய நேரம் / New time" />
          <select className="border rounded-md px-2 py-1 text-sm" style={{ borderColor: "var(--outline-variant)" }} value={newChurch} onChange={(e) => setNewChurch(e.target.value)} aria-label="ஆலயம் / Church">
            {churches.map((c) => <option key={c.id ?? "parish"} value={c.id ?? ""}>{c.name_ta}</option>)}
          </select>
          <button type="button" disabled={move.isPending} onClick={submitMove} className="px-3 py-1 rounded-md text-xs font-bold" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
            <Bi ta="மாற்று" en="Move" />
          </button>
          <span className="text-[11px] text-on-surface-variant">பதிவான கருத்துகளும் மாற்றப்படும் / Booked intentions move too</span>
        </div>
      )}
      <FormError message={error} />
    </li>
  );
}

function AddRow({ day, onPatch }: { day: ScheduleDayView; onPatch: (p: { add_row: ScheduleDayView["stored"]["added_rows"][number] }) => Promise<void> }) {
  const add = useAddExtraMass();
  const churches = (useChurches().data?.data ?? []).filter((c) => c.status === "active");
  const [type, setType] = useState<"mass" | "note">("note");
  const [time, setTime] = useState("");
  const [text, setText] = useState("");
  const [church, setChurch] = useState("");
  const [error, setError] = useState<string | null>(null);

  const hint = type === "note"
    ? "இந்த வார அச்சுத் தாளில் மட்டும்; நாட்காட்டியிலோ திருப்பலி அட்டவணையிலோ தெரியாது — அதற்கு பங்கு நாட்காட்டியில் சேர்க்கவும். / Printed sheet only; not shown on the calendar or timetable — add it on the Parish calendar for that."
    : "உண்மையான திருப்பலி உருவாகும்; நேரம் தேவை; திருப்பலி நோக்கங்களில் தெரியும். / Creates a real Mass in the timetable; time required; shown in Mass intentions.";

  async function submit() {
    setError(null);
    if (!text.trim()) { setError("உரை தேவை / Text required"); return; }
    if (time && !TIME_RE.test(time)) { setError("24 மணி HH:mm / 24-hour HH:mm"); return; }
    if (type === "note") {
      await onPatch({ add_row: { key: newKey(), time: time || null, text_ta: text.trim(), church_id: church || null } });
    } else {
      if (!time) { setError("நேரம் தேவை / Time required"); return; }
      const res = await add.mutateAsync({ date: day.date, time, name_ta: text.trim(), substation_id: church || null, row_type: "mass" });
      if (!res.success) { setError(res.message || "சேர்க்க இயலவில்லை / Could not add"); return; }
    }
    setText(""); setTime("");
  }

  return (
    <div className="no-print flex flex-wrap md:flex-nowrap items-center gap-2 px-4 py-3 border-t" style={{ borderColor: "var(--outline-variant)" }}>
      <select className="w-44 shrink-0 border rounded-md px-2 py-1 text-sm" style={{ borderColor: "var(--outline-variant)" }} value={type} onChange={(e) => setType(e.target.value as typeof type)} aria-label="வகை / Type" title={hint}>
        <option value="note">அச்சுத் தாள் வரி / Sheet-only line</option>
        <option value="mass">புதிய திருப்பலி / New Mass</option>
      </select>
      <input className="w-20 shrink-0 border rounded-md px-2 py-1 text-sm" style={{ borderColor: "var(--outline-variant)" }} value={time} onChange={(e) => setTime(e.target.value)} placeholder="18:30" aria-label="நேரம் / Time" />
      <input className="flex-1 min-w-[12rem] border rounded-md px-2 py-1 text-sm" style={{ borderColor: "var(--outline-variant)" }} value={text} onChange={(e) => setText(e.target.value)} placeholder="செபமாலை, நற்கருணை ஆசீர்" aria-label="உரை / Text" />
      <select className="w-40 shrink-0 border rounded-md px-2 py-1 text-sm" style={{ borderColor: "var(--outline-variant)" }} value={church} onChange={(e) => setChurch(e.target.value)} aria-label="ஆலயம் / Church">
        {churches.map((c) => <option key={c.id ?? "parish"} value={c.id ?? ""}>{c.name_ta}</option>)}
      </select>
      <button type="button" disabled={add.isPending} onClick={submit} className="shrink-0 px-3 py-1 rounded-md text-xs font-bold" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
        <Bi ta="+ சேர்" en="Add" />
      </button>
      <span className="shrink-0 w-5 h-5 rounded-full border text-xs font-bold grid place-items-center cursor-help" style={{ borderColor: "var(--outline-variant)", color: "var(--on-surface-variant)" }} title={hint} aria-label={hint}>i</span>
      <FormError message={error} />
    </div>
  );
}
