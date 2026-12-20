"use client";

import { useState } from "react";
import SlideOver from "@/components/ui/SlideOver";
import { Select, TextInput } from "@/components/ui/Field";
import { formatDate } from "@/lib/utils";
import type { ClashChoice, MassOccurrence } from "@/src/types/liturgy";
import Bi from "./Bi";
import { FormError, TIME_RE } from "./shared";

type Clash = { date: string; mass: MassOccurrence; booked?: number };
type Row = { action: ClashChoice["action"]; repeats: boolean; time: string };

const keyOf = (c: Clash) => `${c.date}|${c.mass.slot_id ?? ""}|${c.mass.exception_id ?? ""}`;

/**
 * "This Mass is within the gap of the one you are saving. What shall I do with it?"
 * Cancel it, move it, or keep both (a warning only). A cancelled timetable Mass can also be
 * dropped on every repeat of the new rule. Answers come back as `ClashChoice[]`.
 */
export default function ClashDialog({
  clashes, onConfirm, onCancel, busy,
}: { clashes: Clash[]; onConfirm: (choices: ClashChoice[]) => void; onCancel: () => void; busy?: boolean }) {
  const [rows, setRows] = useState<Record<string, Row>>(() =>
    Object.fromEntries(clashes.map((c) => [keyOf(c), { action: "keep" as const, repeats: false, time: "" }])),
  );
  const [error, setError] = useState<string | null>(null);
  const set = (c: Clash, patch: Partial<Row>) => setRows((r) => ({ ...r, [keyOf(c)]: { ...r[keyOf(c)], ...patch } }));

  function submit() {
    const out: ClashChoice[] = [];
    for (const c of clashes) {
      const r = rows[keyOf(c)];
      if (r.action === "move" && !TIME_RE.test(r.time.trim())) {
        setError("நகர்த்த புதிய நேரம் தேவை (HH:mm) / A move needs a new time, HH:mm");
        return;
      }
      out.push({
        date: c.date,
        ...(c.mass.slot_id ? { slot_id: c.mass.slot_id } : { exception_id: c.mass.exception_id! }),
        action: r.action,
        ...(r.action === "cancel" && r.repeats && c.mass.slot_id ? { repeats: true } : {}),
        ...(r.action === "move" ? { move_to: { time: r.time.trim() } } : {}),
      });
    }
    setError(null);
    onConfirm(out);
  }

  return (
    <SlideOver
      open
      title="ஒன்றுடன் ஒன்று மோதும் திருப்பலிகள் / Masses that overlap"
      description="புதிய திருப்பலிக்கு அருகில் உள்ளவை. ஒவ்வொன்றையும் என்ன செய்வது? / These are close to the Mass you are saving. What shall I do with each?"
      onClose={onCancel}
    >
      <div className="space-y-4">
        <ul className="space-y-3">
          {clashes.map((c) => {
            const r = rows[keyOf(c)];
            return (
              <li key={keyOf(c)} className="rounded-lg border p-3 space-y-2" style={{ borderColor: "var(--outline-variant)" }}>
                <p className="text-sm font-semibold">
                  {formatDate(c.date)} · {c.mass.time} · <Bi ta={c.mass.name_ta} en={c.mass.name_en} />
                </p>
                {(c.booked ?? 0) > 0 && (
                  <p className="text-xs font-semibold" style={{ color: "var(--on-warning-container)" }}>
                    {c.booked} கருத்துகள் பதிவாகியுள்ளன / {c.booked} intention(s) booked on it
                  </p>
                )}
                <Select value={r.action} onChange={(e) => set(c, { action: e.target.value as Row["action"] })}>
                  <option value="keep">இரண்டையும் வைக்கவும் / Keep both</option>
                  <option value="cancel">அதை ரத்து செய் / Cancel it</option>
                  <option value="move">அதை வேறு நேரத்துக்கு நகர்த்து / Move it to another time</option>
                </Select>
                {r.action === "cancel" && c.mass.slot_id && (
                  <label className="flex items-center gap-2 text-xs">
                    <input type="checkbox" checked={r.repeats} onChange={(e) => set(c, { repeats: e.target.checked })} />
                    <span>இதே முறையில் மீண்டும் ரத்து செய் <span className="text-on-surface-variant">/ Cancel it every time this repeats</span></span>
                  </label>
                )}
                {r.action === "move" && (
                  <TextInput value={r.time} onChange={(e) => set(c, { time: e.target.value })} placeholder="HH:mm" />
                )}
              </li>
            );
          })}
        </ul>
        <FormError message={error} />
        <div className="flex gap-2 justify-end">
          <button type="button" onClick={onCancel} className="px-4 py-2.5 rounded-lg border bg-surface-container-lowest text-sm font-medium" style={{ borderColor: "var(--outline-variant)" }}>
            <Bi ta="பின்செல்" en="Back" />
          </button>
          <button type="button" disabled={busy} onClick={submit} className="px-5 py-2.5 rounded-lg text-sm font-bold disabled:opacity-50" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
            {busy ? "…" : <Bi ta="தொடர்" en="Continue" />}
          </button>
        </div>
      </div>
    </SlideOver>
  );
}
