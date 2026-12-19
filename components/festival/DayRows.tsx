"use client";

import { useState } from "react";
import { TAMIL_RE } from "@/components/liturgy/shared";
import { DateInput, Select, TamilTextInput, TextInput } from "@/components/ui/Field";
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
  /** The Mass's name (novena Mass only; left empty it is named after the festival). */
  title_ta: string;
  title_en: string;
  accepts_intentions: boolean;
}

export const draftOf = (d: FestivalDay): DayDraft => ({
  _id: d._id, date: d.date, ceremony: d.ceremony, time: d.time ?? "", notes_ta: d.notes_ta ?? "", notes_en: d.notes_en ?? "",
  title_ta: d.title_ta ?? "", title_en: d.title_en ?? "", accepts_intentions: d.accepts_intentions !== false,
});

export const blankDay = (ceremony: CeremonyKey = "aaraathanai"): DayDraft => ({
  date: "", ceremony, time: "", notes_ta: "", notes_en: "", title_ta: "", title_en: "", accepts_intentions: true,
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

  // The "add novena Masses" helper: N days counted back from the Thiruvila day.
  const [novenaOpen, setNovenaOpen] = useState(false);
  const [nCount, setNCount] = useState("9");
  const [nTime, setNTime] = useState("06:30");
  const [nTitleTa, setNTitleTa] = useState("");
  const [nTitleEn, setNTitleEn] = useState("");
  const [nError, setNError] = useState<string | null>(null);

  function addNovena() {
    const count = Number(nCount);
    const thiruvila = days.filter((d) => d.ceremony === "thiruvila" && d.date).map((d) => d.date).sort().at(-1);
    if (!Number.isInteger(count) || count < 1 || count > 30) return setNError("நாட்களின் எண்ணிக்கை 1 முதல் 30 / Number of days, 1 to 30");
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(nTime.trim())) return setNError("நேரம் HH:mm / Time as HH:mm");
    if (nTitleTa.trim() && !TAMIL_RE.test(nTitleTa)) return setNError("தலைப்பு தமிழில் / The title must be in Tamil");
    if (!thiruvila) return setNError("முதலில் திருவிழா நாளைச் சேர்க்கவும் / Add the Thiruvila day first");
    const have = new Set(days.filter((d) => d.ceremony === "nava_naal_thirupali").map((d) => d.date));
    const extra: DayDraft[] = [];
    for (let i = count; i >= 1; i--) {
      const date = addDays(thiruvila, -i);
      if (!have.has(date)) extra.push({ ...blankDay("nava_naal_thirupali"), date, time: nTime.trim(), title_ta: nTitleTa.trim(), title_en: nTitleEn.trim() });
    }
    onChange([...days, ...extra].sort((a, b) => a.date.localeCompare(b.date)));
    setNError(null);
    setNovenaOpen(false);
  }

  function fillBetween() {
    const dates = days.map((d) => d.date).filter(Boolean).sort();
    if (dates.length < 2) return;
    const have = new Set(days.map((d) => d.date));
    const extra: DayDraft[] = [];
    for (let d = addDays(dates[0], 1); d < dates[dates.length - 1]; d = addDays(d, 1)) {
      if (!have.has(d)) extra.push({ ...blankDay("aaraathanai"), date: d, time: days.find((x) => x.ceremony === "aaraathanai")?.time ?? "18:30" });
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
            {d.ceremony === "nava_naal_thirupali" && (
              <div className="space-y-2 rounded-lg p-2" style={{ backgroundColor: "#f0fdfa" }}>
                <TamilTextInput value={d.title_ta} onChange={(e) => set(i, { title_ta: e.target.value })} placeholder="திருப்பலியின் தலைப்பு (தமிழ்) / Mass title in Tamil" disabled={readOnly} />
                {errors[`day${i}.title_ta`] && <p className="text-xs" style={{ color: "#dc2626" }}>{errors[`day${i}.title_ta`]}</p>}
                <TextInput value={d.title_en} onChange={(e) => set(i, { title_en: e.target.value })} placeholder="Mass title in English" disabled={readOnly} />
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={d.accepts_intentions} onChange={(e) => set(i, { accepts_intentions: e.target.checked })} disabled={readOnly} />
                  <span>கருத்துகள் ஏற்கப்படும் <span className="text-[11px] text-slate-500">/ Takes Mass intentions</span></span>
                </label>
              </div>
            )}
            <TamilTextInput value={d.notes_ta} onChange={(e) => set(i, { notes_ta: e.target.value })} placeholder="குறிப்பு / Note" disabled={readOnly} />
            {festivalId && saved1 && saved1.date <= today && <RecordControl festivalId={festivalId} day={saved1} />}
            {saved1?.record && saved1.date <= today && (
              <p className="text-[11px] text-slate-500">{formatDate(saved1.date)} — {RECORD[saved1.record.status].ta} / {RECORD[saved1.record.status].en}{saved1.record.note ? `: ${saved1.record.note}` : ""}</p>
            )}
          </div>
        );
      })}
      {!readOnly && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => onChange([...days, blankDay()])} className="px-3 py-2 rounded-lg border bg-white text-sm font-semibold" style={{ borderColor: "#dce3e9", color: "#0D5C63" }}>
            <Bi ta="நாள் சேர்" en="Add a day" />
          </button>
          <button type="button" onClick={fillBetween} className="px-3 py-2 rounded-lg border bg-white text-sm font-semibold" style={{ borderColor: "#dce3e9", color: "#0D5C63" }}>
            <Bi ta="இடைப்பட்ட நாட்களுக்கு மாலை ஆராதனை" en="Aaraathanai on every day between" />
          </button>
          <button type="button" onClick={() => setNovenaOpen((v) => !v)} className="px-3 py-2 rounded-lg border bg-white text-sm font-semibold" style={{ borderColor: "#dce3e9", color: "#0D5C63" }}>
            <Bi ta="நவநாள் திருப்பலிகளைச் சேர்" en="Add Nava naal Masses" />
          </button>
        </div>
      )}
      {!readOnly && novenaOpen && (
        <div className="rounded-lg border p-3 space-y-2" style={{ borderColor: "#99f6e4", backgroundColor: "#f0fdfa" }}>
          <p className="text-xs text-slate-600">திருவிழா நாளுக்கு முந்தைய நாட்களுக்குத் திருப்பலிகள் சேர்க்கப்படும். / Adds one Mass for each day before the Thiruvila day.</p>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs space-y-1"><Bi ta="நாட்கள்" en="Days before" /><TextInput value={nCount} onChange={(e) => setNCount(e.target.value)} inputMode="numeric" maxLength={2} /></label>
            <label className="text-xs space-y-1"><Bi ta="நேரம்" en="Time" /><TextInput value={nTime} onChange={(e) => setNTime(e.target.value)} maxLength={5} inputMode="numeric" /></label>
          </div>
          <TamilTextInput value={nTitleTa} onChange={(e) => setNTitleTa(e.target.value)} placeholder="திருப்பலியின் தலைப்பு (தமிழ்) / Mass title in Tamil" />
          <TextInput value={nTitleEn} onChange={(e) => setNTitleEn(e.target.value)} placeholder="Mass title in English" />
          {nError && <p role="alert" className="text-xs" style={{ color: "#dc2626" }}>{nError}</p>}
          <button type="button" onClick={addNovena} className="px-3 py-2 rounded-lg text-sm font-bold" style={{ backgroundColor: "#F59E0B", color: "#0D5C63" }}>
            <Bi ta="சேர்" en="Add the Masses" />
          </button>
        </div>
      )}
    </div>
  );
}
