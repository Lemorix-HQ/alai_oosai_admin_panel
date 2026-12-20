"use client";

import { useMemo, useState } from "react";
import { TAMIL_RE } from "@/components/liturgy/shared";
import { DateInput, Select, TamilTextInput, TextInput } from "@/components/ui/Field";
import Bi from "@/components/liturgy/Bi";
import { CEREMONIES, CEREMONY_KEYS } from "@/src/lib/ceremonies";
import { formatDate, todayIST } from "@/lib/utils";
import { useRecordFestivalDay } from "@/hooks/useFestivals";
import type { CeremonyKey, DayRecordStatus, FestivalDay } from "@/src/types/festival";

export interface DayDraft {
  /** Stable id for the row while editing (the server id once saved), so a row keeps its place when its date changes. */
  key: string;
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

let seq = 0;
const newKey = () => `new-${++seq}`;

export const draftOf = (d: FestivalDay): DayDraft => ({
  key: d._id, _id: d._id, date: d.date, ceremony: d.ceremony, time: d.time ?? "", notes_ta: d.notes_ta ?? "", notes_en: d.notes_en ?? "",
  title_ta: d.title_ta ?? "", title_en: d.title_en ?? "", accepts_intentions: d.accepts_intentions !== false,
});

export const blankDay = (ceremony: CeremonyKey = "aaraathanai"): DayDraft => ({
  key: newKey(), date: "", ceremony, time: "", notes_ta: "", notes_en: "", title_ta: "", title_en: "", accepts_intentions: true,
});

const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const weekdayOf = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  return {
    ta: d.toLocaleDateString("ta-IN", { weekday: "long", timeZone: "UTC" }),
    en: d.toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" }),
  };
};

/** One colour per ceremony, so the list can be read at a glance. */
const TONE: Record<CeremonyKey, { bg: string; fg: string }> = {
  vespers: { bg: "var(--purple-container)", fg: "var(--on-purple-container)" },
  kodi_etram: { bg: "var(--error-container)", fg: "var(--on-error-container)" },
  aaraathanai: { bg: "var(--warning-container)", fg: "var(--on-warning-container)" },
  nava_naal_thirupali: { bg: "var(--cyan-container)", fg: "var(--on-cyan-container)" },
  thiruvila: { bg: "var(--success-container)", fg: "var(--on-success-container)" },
  kodi_irakkam: { bg: "var(--secondary-container)", fg: "var(--on-secondary-container)" },
  other: { bg: "var(--surface-container-high)", fg: "var(--on-surface-variant)" },
};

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
    <div className="flex flex-wrap items-center gap-2 pt-2 border-t text-xs" style={{ borderColor: "var(--outline-variant)" }}>
      <span className="font-semibold text-on-surface-variant"><Bi ta="நடந்தது என்ன?" en="What happened" /></span>
      <Select value={status} onChange={(e) => setStatus(e.target.value as DayRecordStatus)} className="max-w-[9rem]">
        {(Object.keys(RECORD) as DayRecordStatus[]).map((k) => <option key={k} value={k}>{RECORD[k].ta} / {RECORD[k].en}</option>)}
      </Select>
      <TextInput value={note} onChange={(e) => setNote(e.target.value)} placeholder="குறிப்பு / Note" className="flex-1 min-w-[8rem]" />
      <button type="button" disabled={record.isPending} onClick={save} className="px-3 py-1.5 rounded-lg border bg-surface-container-lowest font-semibold" style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}>
        <Bi ta="பதிவு" en="Record" />
      </button>
      {msg && <span className="text-on-surface-variant">{msg}</span>}
    </div>
  );
}

const quickBtn = "px-3 py-2 rounded-lg border bg-surface-container-lowest text-xs font-semibold text-left";

/**
 * The days of a festival, grouped by date: a heading per day (with its weekday) and, under it, one
 * compact card per ceremony. A card shows time, ceremony and title at a glance and opens to edit.
 */
export default function DayRows({
  days, onChange, errors, readOnly, festivalId, saved,
}: {
  days: DayDraft[]; onChange: (d: DayDraft[]) => void; errors: Record<string, string>;
  readOnly?: boolean;
  /** Set when the festival is confirmed or held: past days then take a record. */
  festivalId?: string; saved?: FestivalDay[];
}) {
  const today = todayIST();
  // Rows the user opened. A new row opens itself; a row with a problem is always open.
  const [open, setOpen] = useState<Set<string>>(() => new Set(days.filter((d) => !d._id).map((d) => d.key)));
  const toggle = (key: string) => setOpen((o) => { const n = new Set(o); if (n.has(key)) n.delete(key); else n.add(key); return n; });
  const reveal = (...keys: string[]) => setOpen((o) => new Set([...o, ...keys]));

  const set = (key: string, patch: Partial<DayDraft>) => onChange(days.map((d) => (d.key === key ? { ...d, ...patch } : d)));
  const remove = (key: string) => onChange(days.filter((d) => d.key !== key));
  const add = (row: DayDraft) => { onChange([...days, row]); reveal(row.key); };

  const hasError = (i: number) => Object.keys(errors).some((k) => k.startsWith(`day${i}.`));

  // Groups by date, in date order; rows with no date yet come first. Inside a day, by time.
  const groups = useMemo(() => {
    const byDate = new Map<string, { row: DayDraft; index: number }[]>();
    days.forEach((row, index) => { const g = byDate.get(row.date) ?? []; g.push({ row, index }); byDate.set(row.date, g); });
    return [...byDate.entries()]
      .sort(([a], [b]) => (a === "" ? -1 : b === "" ? 1 : a.localeCompare(b)))
      .map(([date, rows]) => ({ date, rows: rows.sort((x, y) => (x.row.time || "99").localeCompare(y.row.time || "99")) }));
  }, [days]);

  const dated = days.map((d) => d.date).filter(Boolean).sort();
  const distinctDays = new Set(dated).size;

  // ---- quick adds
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
    onChange([...days, ...extra]);
    setNError(null);
    setNovenaOpen(false);
  }

  function fillBetween() {
    if (dated.length < 2) return;
    const have = new Set(days.map((d) => d.date));
    const extra: DayDraft[] = [];
    for (let d = addDays(dated[0], 1); d < dated[dated.length - 1]; d = addDays(d, 1)) {
      if (!have.has(d)) extra.push({ ...blankDay("aaraathanai"), date: d, time: days.find((x) => x.ceremony === "aaraathanai")?.time ?? "18:30" });
    }
    onChange([...days, ...extra]);
  }

  function renderRow({ row, index }: { row: DayDraft; index: number }) {
    const tone = TONE[row.ceremony];
    const label = CEREMONIES[row.ceremony];
    const isOpen = open.has(row.key) || hasError(index);
    const savedDay = saved?.find((s) => s._id === row._id);
    const past = Boolean(row.date) && row.date <= today;
    const novena = row.ceremony === "nava_naal_thirupali";
    const title = row.title_ta || row.title_en;
    return (
      <li key={row.key} className="rounded-lg bg-surface-container-lowest overflow-hidden shadow-sm" style={{ borderColor: hasError(index) ? "color-mix(in srgb, var(--error) 45%, transparent)" : "var(--outline-variant)", borderLeft: `4px solid ${tone.fg}` }}>
        <button type="button" onClick={() => toggle(row.key)} aria-expanded={isOpen} className="w-full flex items-center gap-2 px-3 py-2 text-left">
          <span className="w-12 shrink-0 text-sm font-bold tabular-nums">{row.time || <span className="text-outline">--:--</span>}</span>
          <span className="min-w-0 flex-1">
            <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold" style={{ backgroundColor: tone.bg, color: tone.fg }}>{label.ta}</span>
            {title && <span className="block text-xs text-on-surface-variant truncate mt-0.5">{title}</span>}
            {novena && !row.accepts_intentions && <span className="block text-[11px] text-on-surface-variant">கருத்துகள் இல்லை / No intentions</span>}
          </span>
          {savedDay?.record && past && (
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ backgroundColor: "var(--surface-container)", color: "var(--on-surface-variant)" }}>{RECORD[savedDay.record.status].ta}</span>
          )}
          {hasError(index) && <span className="material-symbols-outlined text-base" style={{ color: "var(--error)" }}>error</span>}
          <span className="material-symbols-outlined text-base text-outline">{isOpen ? "expand_less" : "expand_more"}</span>
        </button>
        {isOpen && (
          <div className="px-3 pb-3 pt-1 space-y-2 border-t" style={{ borderColor: "var(--outline-variant)" }}>
            <div className="grid grid-cols-[minmax(9.5rem,1fr)_5.5rem] gap-2 items-start">
              <label className="text-[11px] text-on-surface-variant space-y-1"><Bi ta="தேதி" en="Date" />
                <DateInput value={row.date} onValueChange={(v) => set(row.key, { date: v })} disabled={readOnly} />
                {errors[`day${index}.date`] && <span className="block text-xs" style={{ color: "var(--error)" }}>{errors[`day${index}.date`]}</span>}
              </label>
              <label className="text-[11px] text-on-surface-variant space-y-1"><Bi ta="நேரம்" en="Time" />
                <TextInput value={row.time} onChange={(e) => set(row.key, { time: e.target.value })} placeholder="18:30" maxLength={5} inputMode="numeric" disabled={readOnly} />
                {errors[`day${index}.time`] && <span className="block text-xs" style={{ color: "var(--error)" }}>{errors[`day${index}.time`]}</span>}
              </label>
            </div>
            <label className="block text-[11px] text-on-surface-variant space-y-1"><Bi ta="நிகழ்வு" en="Ceremony" />
              <Select value={row.ceremony} onChange={(e) => set(row.key, { ceremony: e.target.value as CeremonyKey })} disabled={readOnly}>
                {CEREMONY_KEYS.map((k) => <option key={k} value={k}>{CEREMONIES[k].ta} / {CEREMONIES[k].en}</option>)}
              </Select>
            </label>
            {novena && (
              <div className="space-y-2 rounded-lg p-2" style={{ backgroundColor: "var(--primary-tint)" }}>
                <TamilTextInput value={row.title_ta} onChange={(e) => set(row.key, { title_ta: e.target.value })} placeholder="திருப்பலியின் தலைப்பு (தமிழ்) / Mass title in Tamil" disabled={readOnly} />
                {errors[`day${index}.title_ta`] && <p className="text-xs" style={{ color: "var(--error)" }}>{errors[`day${index}.title_ta`]}</p>}
                <TextInput value={row.title_en} onChange={(e) => set(row.key, { title_en: e.target.value })} placeholder="Mass title in English" disabled={readOnly} />
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={row.accepts_intentions} onChange={(e) => set(row.key, { accepts_intentions: e.target.checked })} disabled={readOnly} />
                  <span>கருத்துகள் ஏற்கப்படும் <span className="text-[11px] text-on-surface-variant">/ Takes Mass intentions</span></span>
                </label>
              </div>
            )}
            <TamilTextInput value={row.notes_ta} onChange={(e) => set(row.key, { notes_ta: e.target.value })} placeholder="குறிப்பு / Note" disabled={readOnly} />
            {festivalId && savedDay && past && <RecordControl festivalId={festivalId} day={savedDay} />}
            {savedDay?.record && past && (
              <p className="text-[11px] text-on-surface-variant">{formatDate(savedDay.date)} — {RECORD[savedDay.record.status].ta} / {RECORD[savedDay.record.status].en}{savedDay.record.note ? `: ${savedDay.record.note}` : ""}</p>
            )}
            {!readOnly && (
              <div className="flex justify-end">
                <button type="button" onClick={() => remove(row.key)} className="text-xs font-semibold px-2 py-1 rounded-lg" style={{ color: "var(--error)" }}>
                  <span className="material-symbols-outlined text-[14px] align-middle">delete</span> <Bi ta="நீக்கு" en="Remove" className="inline-flex" />
                </button>
              </div>
            )}
          </div>
        )}
      </li>
    );
  }

  return (
    <div className="space-y-3">
      {/* what is here, in one line */}
      <p className="text-xs text-on-surface-variant">
        {days.length === 0 ? (
          <>இன்னும் நாட்கள் இல்லை / No days yet</>
        ) : (
          <>
            <b>{distinctDays}</b> நாட்கள் / days · <b>{days.length}</b> நிகழ்வுகள் / ceremonies
            {dated.length > 0 && <> · {formatDate(dated[0])} – {formatDate(dated[dated.length - 1])}</>}
          </>
        )}
      </p>

      {!readOnly && (
        <div className="rounded-lg border p-2 space-y-2" style={{ borderColor: "var(--outline-variant)", backgroundColor: "var(--surface-container-low)" }}>
          <div className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wide"><Bi ta="விரைவாகச் சேர்" en="Quick add" /></div>
          <div className="grid grid-cols-1 gap-2">
            <button type="button" onClick={() => add(blankDay())} className={quickBtn} style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}>
              <Bi ta="+ ஒரு நிகழ்வு" en="Add one ceremony" />
            </button>
            <button type="button" onClick={fillBetween} className={quickBtn} style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}>
              <Bi ta="இடைப்பட்ட நாட்களுக்கு மாலை ஆராதனை" en="Aaraathanai on every day between" />
            </button>
            <button type="button" onClick={() => setNovenaOpen((v) => !v)} aria-expanded={novenaOpen} className={quickBtn} style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}>
              <Bi ta="நவநாள் திருப்பலிகளைச் சேர்" en="Add Nava naal Masses" />
            </button>
          </div>
          {novenaOpen && (
            <div className="rounded-lg border p-3 space-y-2" style={{ borderColor: "var(--primary-container)", backgroundColor: "var(--primary-tint)" }}>
              <p className="text-xs text-on-surface-variant">திருவிழா நாளுக்கு முந்தைய நாட்களுக்குத் திருப்பலிகள் சேர்க்கப்படும். / Adds one Mass for each day before the Thiruvila day.</p>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs space-y-1"><Bi ta="நாட்கள்" en="Days before" /><TextInput value={nCount} onChange={(e) => setNCount(e.target.value)} inputMode="numeric" maxLength={2} /></label>
                <label className="text-xs space-y-1"><Bi ta="நேரம்" en="Time" /><TextInput value={nTime} onChange={(e) => setNTime(e.target.value)} maxLength={5} inputMode="numeric" /></label>
              </div>
              <TamilTextInput value={nTitleTa} onChange={(e) => setNTitleTa(e.target.value)} placeholder="திருப்பலியின் தலைப்பு (தமிழ்) / Mass title in Tamil" />
              <TextInput value={nTitleEn} onChange={(e) => setNTitleEn(e.target.value)} placeholder="Mass title in English" />
              {nError && <p role="alert" className="text-xs" style={{ color: "var(--error)" }}>{nError}</p>}
              <button type="button" onClick={addNovena} className="px-3 py-2 rounded-lg text-sm font-bold" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
                <Bi ta="சேர்" en="Add the Masses" />
              </button>
            </div>
          )}
        </div>
      )}

      <div className="space-y-4">
        {groups.map((g) => {
          const wd = g.date ? weekdayOf(g.date) : null;
          return (
            <section key={g.date || "undated"}>
              <header className="flex items-center gap-2 mb-1.5">
                <div className="min-w-0 flex-1">
                  {g.date ? (
                    <h4 className="text-sm font-bold" style={{ color: "var(--primary)" }}>
                      {formatDate(g.date)} <span className="font-normal text-on-surface-variant">· {wd!.ta} / {wd!.en}</span>
                    </h4>
                  ) : (
                    <h4 className="text-sm font-bold" style={{ color: "var(--on-warning-container)" }}><Bi ta="தேதி இன்னும் இல்லை" en="Date not set yet" /></h4>
                  )}
                </div>
                {!readOnly && g.date && (
                  <button type="button" onClick={() => add({ ...blankDay(), date: g.date })} className="text-xs font-semibold px-2 py-1 rounded-lg border bg-surface-container-lowest" style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}>
                    <Bi ta="+ இந்த நாளில்" en="Add to this day" />
                  </button>
                )}
              </header>
              <ul className="space-y-1.5">{g.rows.map(renderRow)}</ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
