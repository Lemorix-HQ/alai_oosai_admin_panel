"use client";

import { DateInput, Select, TamilTextInput } from "@/components/ui/Field";
import { useAnbiyams } from "@/hooks/useStructure";
import type { BannsDetails } from "@/src/types/calendar";
import { formatDate } from "@/lib/utils";
import { BField, NOT_TAMIL, TAMIL_RE } from "@/components/liturgy/shared";
import { bannsSundays } from "./categories";

export const MAX_READINGS = 3;

/** The reading dates must be 1-3, valid, each strictly before the wedding, and all different. Returns a message or "". */
export function validateReadingDates(dates: string[], wedding: string): string {
  if (dates.length < 1 || dates.length > MAX_READINGS) return "1 முதல் 3 நாட்கள் தேவை / Give 1 to 3 reading dates";
  if (dates.some((d) => !/^\d{4}-\d{2}-\d{2}$/.test(d))) return "எல்லா அறிவிப்பு நாட்களையும் நிரப்பவும் / Fill in every reading date";
  if (wedding && dates.some((d) => d >= wedding)) return "அறிவிப்பு நாள் திருமண நாளுக்கு முன் இருக்க வேண்டும் / Each reading must be before the wedding";
  if (new Set(dates).size !== dates.length) return "அறிவிப்பு நாட்கள் வேறுபட வேண்டும் / Reading dates must all be different";
  return "";
}


export interface PartnerValues {
  name_ta: string; father_ta: string; mother_ta: string;
  home: "our_parish" | "other";
  anbiyam_id: string; diocese_ta: string; parish_ta: string; church_ta: string;
}
export interface BannsValues { groom: PartnerValues; bride: PartnerValues }

const EMPTY_PARTNER: PartnerValues = { name_ta: "", father_ta: "", mother_ta: "", home: "our_parish", anbiyam_id: "", diocese_ta: "", parish_ta: "", church_ta: "" };
export const EMPTY_BANNS: BannsValues = { groom: EMPTY_PARTNER, bride: EMPTY_PARTNER };

/** A stored banns entry as form values; an older free-text entry keeps its name and parish, parents to re-enter. */
export function bannsValuesOf(b: BannsDetails | undefined): BannsValues {
  if (!b) return EMPTY_BANNS;
  const side = (k: "groom" | "bride"): PartnerValues => {
    const p = b[k];
    if (p) return { ...EMPTY_PARTNER, ...p, anbiyam_id: p.anbiyam_id ?? "", diocese_ta: p.diocese_ta ?? "", parish_ta: p.parish_ta ?? "", church_ta: p.church_ta ?? "" };
    return { ...EMPTY_PARTNER, name_ta: b[`${k}_name_ta`] ?? "", home: "other", parish_ta: b[`${k}_parish_ta`] ?? "" };
  };
  return { groom: side("groom"), bride: side("bride") };
}

/** Names and parents in Tamil; our parish needs an Anbiyam, another parish its name. Errors keyed "groom.name_ta" etc. */
export function validateBanns(v: BannsValues): Record<string, string> {
  const errs: Record<string, string> = {};
  for (const side of ["groom", "bride"] as const) {
    const p = v[side];
    for (const k of ["name_ta", "father_ta", "mother_ta"] as const) if (!TAMIL_RE.test(p[k])) errs[`${side}.${k}`] = NOT_TAMIL;
    if (p.home === "our_parish" && !p.anbiyam_id) errs[`${side}.anbiyam_id`] = "அன்பியம் தேவை / Choose the Anbiyam";
    if (p.home === "other" && !TAMIL_RE.test(p.parish_ta)) errs[`${side}.parish_ta`] = NOT_TAMIL;
  }
  return errs;
}

/** The payload's partner: only the fields its home needs. */
export function partnerPayload(p: PartnerValues) {
  const base = { name_ta: p.name_ta.trim(), father_ta: p.father_ta.trim(), mother_ta: p.mother_ta.trim(), home: p.home };
  return p.home === "our_parish"
    ? { ...base, anbiyam_id: p.anbiyam_id }
    : { ...base, diocese_ta: p.diocese_ta.trim() || undefined, parish_ta: p.parish_ta.trim(), church_ta: p.church_ta.trim() || undefined };
}

const FIELDS: { side: "groom" | "bride"; ta: string; en: string }[] = [
  { side: "groom", ta: "மணமகன்", en: "Groom" },
  { side: "bride", ta: "மணமகள்", en: "Bride" },
];

/** Banns fields plus the three reading Sundays, read-only, worked out from the wedding date (the entry's date). */
export default function BannsFields({
  values, errors, wedding, onChange, readingDates, onReadingDates,
}: {
  values: BannsValues;
  errors: Record<string, string>;
  /** The wedding date, yyyy-mm-dd, or "" while unset. */
  wedding: string;
  onChange: (v: BannsValues) => void;
  /** 1-3 reading dates, yyyy-mm-dd ("" while a box is empty). */
  readingDates: string[];
  onReadingDates: (d: string[]) => void;
}) {
  const anbiyams = useAnbiyams().data?.data ?? [];
  const set = (side: "groom" | "bride", k: keyof PartnerValues) => (e: { target: { value: string } }) =>
    onChange({ ...values, [side]: { ...values[side], [k]: e.target.value } });
  return (
    <div className="space-y-4 rounded-lg border p-3" style={{ borderColor: "var(--outline-variant)" }}>
      <p className="text-xs font-bold" style={{ color: "var(--primary)" }}>திருமண அறிவிப்பு விவரம் / Banns details (தேதி = திருமண நாள் / date = wedding day)</p>
      {FIELDS.map((f) => {
        const p = values[f.side];
        const err = (k: string) => errors[`${f.side}.${k}`];
        return (
          <fieldset key={f.side} className="space-y-3 border-t pt-3" style={{ borderColor: "var(--outline-variant)" }}>
            <legend className="text-xs font-bold" style={{ color: "var(--primary)" }}>{f.ta} / {f.en}</legend>
            <BField ta={`${f.ta} பெயர்`} en={`${f.en} name`} required lang="tamil" error={err("name_ta")}>
              <TamilTextInput value={p.name_ta} onChange={set(f.side, "name_ta")} />
            </BField>
            <div className="grid grid-cols-2 gap-3">
              <BField ta="தந்தை" en="Father" required lang="tamil" error={err("father_ta")}>
                <TamilTextInput value={p.father_ta} onChange={set(f.side, "father_ta")} />
              </BField>
              <BField ta="தாய்" en="Mother" required lang="tamil" error={err("mother_ta")}>
                <TamilTextInput value={p.mother_ta} onChange={set(f.side, "mother_ta")} />
              </BField>
            </div>
            <div className="flex gap-4 text-sm">
              <label className="flex items-center gap-1"><input type="radio" checked={p.home === "our_parish"} onChange={() => onChange({ ...values, [f.side]: { ...p, home: "our_parish" } })} /> நமது பங்கு / Our parish</label>
              <label className="flex items-center gap-1"><input type="radio" checked={p.home === "other"} onChange={() => onChange({ ...values, [f.side]: { ...p, home: "other" } })} /> வேறு பங்கு / Other parish</label>
            </div>
            {p.home === "our_parish" ? (
              <BField ta="அன்பியம்" en="Anbiyam" required error={err("anbiyam_id")}>
                <Select value={p.anbiyam_id} onChange={set(f.side, "anbiyam_id")}>
                  <option value="">—</option>
                  {anbiyams.map((a) => <option key={a._id} value={a._id}>{a.name_ta || a.name}</option>)}
                </Select>
              </BField>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                <BField ta="மறைமாவட்டம்" en="Diocese (blank = ours)" lang="tamil">
                  <TamilTextInput value={p.diocese_ta} onChange={set(f.side, "diocese_ta")} />
                </BField>
                <BField ta="பங்கு" en="Parish" required lang="tamil" error={err("parish_ta")}>
                  <TamilTextInput value={p.parish_ta} onChange={set(f.side, "parish_ta")} placeholder="புதுகோட்டை" />
                </BField>
                <BField ta="ஆலயம்" en="Church" lang="tamil">
                  <TamilTextInput value={p.church_ta} onChange={set(f.side, "church_ta")} placeholder="புனித வளனார்" />
                </BField>
              </div>
            )}
          </fieldset>
        );
      })}
      <div className="text-xs space-y-2" style={{ color: "var(--on-surface-variant)" }}>
        <p className="font-bold">அறிவிப்பு நாட்கள் (1–3) / Banns reading dates (1–3)</p>
        {!wedding ? (
          <p className="text-on-surface-variant">திருமண நாளைத் தேர்ந்தெடுக்கவும் / Choose the wedding date</p>
        ) : (
          <>
            {readingDates.map((d, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="flex-1"><DateInput value={d} onValueChange={(v) => onReadingDates(readingDates.map((x, k) => (k === i ? v : x)))} /></div>
                <button
                  type="button"
                  disabled={readingDates.length <= 1}
                  onClick={() => onReadingDates(readingDates.filter((_, k) => k !== i))}
                  className="px-2 py-1.5 rounded-lg border text-xs font-semibold disabled:opacity-40"
                  style={{ borderColor: "var(--outline-variant)" }}
                >
                  நீக்கு / Remove
                </button>
              </div>
            ))}
            <div className="flex gap-2 flex-wrap">
              {readingDates.length < MAX_READINGS && (
                <button type="button" onClick={() => onReadingDates([...readingDates, ""])} className="px-3 py-1.5 rounded-lg border text-xs font-semibold" style={{ borderColor: "var(--outline-variant)" }}>
                  + நாள் சேர் / Add a date
                </button>
              )}
              <button type="button" onClick={() => onReadingDates(bannsSundays(wedding))} className="px-3 py-1.5 rounded-lg border text-xs font-semibold" style={{ borderColor: "var(--outline-variant)" }}>
                பரிந்துரை ஞாயிறுகள் / Use suggested Sundays
              </button>
            </div>
            {errors.reading_dates && <p role="alert" className="text-[11px]" style={{ color: "var(--error)" }}>{errors.reading_dates}</p>}
            {readingDates.some((d) => d) && <p className="text-[11px] text-on-surface-variant">{readingDates.filter(Boolean).map(formatDate).join(" · ")}</p>}
          </>
        )}
      </div>
    </div>
  );
}
