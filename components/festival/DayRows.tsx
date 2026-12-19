"use client";

import { useState } from "react";
import { DateInput, Select, TextInput } from "@/components/ui/Field";
import Bi from "@/components/liturgy/Bi";
import { CEREMONIES, CEREMONY_KEYS } from "@/src/lib/ceremonies";
import { formatDate, todayIST } from "@/lib/utils";
import { useRecordFestivalDay } from "@/hooks/useFestivals";
import type { CeremonyKey, DayRecordStatus, FestivalDay } from "@/src/types/festival";

export interface DayDraft {
  _id?: string;
  date: string;
  ceremony: CeremonyKey;
  time: string;
  notes_ta: string;
  notes_en: string;
}

export const draftOf = (d: FestivalDay): DayDraft => ({
  _id: d._id, date: d.date, ceremony: d.ceremony, time: d.time ?? "", notes_ta: d.notes_ta ?? "", notes_en: d.notes_en ?? "",
});

const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

const RECORD: Record<DayRecordStatus, { ta: string; en: string }> = {
  held: { ta: "நடைபெற்றது", en: "Held" },
  cancelled: { ta: "ரத்து", en: "Cancelled" },
  moved: { ta: "மாற்றப்பட்டது", en: "Moved" },
};

/** What happened on a day that has passed: held, cancelled or moved, with a note. */
function RecordControl({ festivalId, day }: { festivalId: string; day: FestivalDay }) {
  const record = useRecordFestivalDay();
  const [status, setStatus] = useState<DayRecordStatus>(day.record?.status ?? "held");
  const [note, setNote] = useState(day.record?.note ?? "");
  const [msg, setMsg] = useState<string | null>(null);
  async function save() {
    const res = await record.mutateAsync({ id: festivalId, dayId: day._id, status, note: note.trim() || undefined });
    setMsg(res.success ? "பதிவானது / Recorded" : res.message);
  }
  return (
    <div className="flex flex-wrap items-center gap-2 mt-2 text-xs">
      <Select value={status} onChange={(e) => setStatus(e.target.value as DayRecordStatus)} className="max-w-[9rem]">
        {(Object.keys(RECORD) as DayRecordStatus[]).map((k) => <option key={k} value={k}>{RECORD[k].ta} / {RECORD[k].en}</option>)}
      </Select>
      <TextInput value={note} onChange={(e) => setNote(e.target.value)} placeholder="குறிப்பு / Note" className="flex-1 min-w-[8rem]" />
      <button type="button" disabled={record.isPending} onClick={save} className="px-3 py-1.5 rounded-lg border bg-white font-semibold" style={{ borderColor: "#dce3e9", color: "#0D5C63" }}>
        <Bi ta="பதிவு" en="Record" />
      </button>
      {msg && <span className="text-slate-500">{msg}</span>}
    </div>
  );
}

/** The days of a festival: one row each, with an "evening Aaraathanai on every day between" helper. */
export default function DayRows({
  days, onChange, errors, readOnly, festivalId, saved,
}: {
  days: DayDraft[]; onChange: (d: DayDraft[]) => void; errors: Record<string, string>;
  readOnly?: boolean;
  /** Set when the festival is confirmed or held: past days then take a record. */
  festivalId?: string; saved?: FestivalDay[];
}) {
  const set = (i: number, patch: Partial<DayDraft>) => onChange(days.map((d, j) => (j === i ? { ...d, ...patch } : d)));
  const today = todayIST();

  function fillBetween() {
    const dates = days.map((d) => d.date).filter(Boolean).sort();
    if (dates.length < 2) return;
    const have = new Set(days.map((d) => d.date));
    const extra: DayDraft[] = [];
    for (let d = addDays(dates[0], 1); d < dates[dates.length - 1]; d = addDays(d, 1)) {
      if (!have.has(d)) extra.push({ date: d, ceremony: "aaraathanai", time: days.find((x) => x.ceremony === "aaraathanai")?.time ?? "18:30", notes_ta: "", notes_en: "" });
    }
    onChange([...days, ...extra].sort((a, b) => a.date.localeCompare(b.date)));
  }

  return (
    <div className="space-y-3">
      {days.map((d, i) => {
        const saved1 = saved?.find((s) => s._id === d._id);
        return (
          <div key={d._id ?? `new-${i}`} className="rounded-lg border p-3 space-y-2" style={{ borderColor: "#e2e8f0" }}>
            <div className="grid grid-cols-[minmax(9.5rem,1fr)_5.5rem_auto] gap-2 items-start">
              <div>
                <DateInput value={d.date} onValueChange={(v) => set(i, { date: v })} disabled={readOnly} />
                {errors[`day${i}.date`] && <p className="text-xs mt-1" style={{ color: "#dc2626" }}>{errors[`day${i}.date`]}</p>}
              </div>
              <div>
                <TextInput value={d.time} onChange={(e) => set(i, { time: e.target.value })} placeholder="18:30" maxLength={5} inputMode="numeric" disabled={readOnly} />
                {errors[`day${i}.time`] && <p className="text-xs mt-1" style={{ color: "#dc2626" }}>{errors[`day${i}.time`]}</p>}
              </div>
              {!readOnly ? (
                <button type="button" aria-label="Remove day" onClick={() => onChange(days.filter((_, j) => j !== i))} className="p-2 rounded-lg border bg-white" style={{ borderColor: "#dce3e9" }}>
                  <span className="material-symbols-outlined text-base align-middle">delete</span>
                </button>
              ) : <span />}
            </div>
            <Select value={d.ceremony} onChange={(e) => set(i, { ceremony: e.target.value as CeremonyKey })} disabled={readOnly}>
              {CEREMONY_KEYS.map((k) => <option key={k} value={k}>{CEREMONIES[k].ta} / {CEREMONIES[k].en}</option>)}
            </Select>
            <TextInput value={d.notes_ta} onChange={(e) => set(i, { notes_ta: e.target.value })} placeholder="குறிப்பு / Note" disabled={readOnly} />
            {festivalId && saved1 && saved1.date <= today && <RecordControl festivalId={festivalId} day={saved1} />}
            {saved1?.record && saved1.date <= today && (
              <p className="text-[11px] text-slate-500">{formatDate(saved1.date)} — {RECORD[saved1.record.status].ta} / {RECORD[saved1.record.status].en}{saved1.record.note ? `: ${saved1.record.note}` : ""}</p>
            )}
          </div>
        );
      })}
      {!readOnly && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => onChange([...days, { date: "", ceremony: "aaraathanai", time: "", notes_ta: "", notes_en: "" }])} className="px-3 py-2 rounded-lg border bg-white text-sm font-semibold" style={{ borderColor: "#dce3e9", color: "#0D5C63" }}>
            <Bi ta="நாள் சேர்" en="Add a day" />
          </button>
          <button type="button" onClick={fillBetween} className="px-3 py-2 rounded-lg border bg-white text-sm font-semibold" style={{ borderColor: "#dce3e9", color: "#0D5C63" }}>
            <Bi ta="இடைப்பட்ட நாட்களுக்கு மாலை ஆராதனை" en="Aaraathanai on every day between" />
          </button>
        </div>
      )}
    </div>
  );
}
