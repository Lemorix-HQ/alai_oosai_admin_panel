"use client";

import { DateInput, TamilTextInput } from "@/components/ui/Field";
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

export const sameDates = (a: string[], b: string[]) => a.length === b.length && a.every((d, i) => d === b[i]);

export interface BannsValues {
  groom_name_ta: string; groom_parents_ta: string; groom_parish_ta: string;
  bride_name_ta: string; bride_parents_ta: string; bride_parish_ta: string;
}
export const EMPTY_BANNS: BannsValues = {
  groom_name_ta: "", groom_parents_ta: "", groom_parish_ta: "",
  bride_name_ta: "", bride_parents_ta: "", bride_parish_ta: "",
};

/** The six Tamil fields must each hold Tamil script; returns an error per empty or non-Tamil one. */
export function validateBanns(v: BannsValues): Record<string, string> {
  const errs: Record<string, string> = {};
  for (const k of Object.keys(v) as (keyof BannsValues)[]) if (!TAMIL_RE.test(v[k])) errs[k] = NOT_TAMIL;
  return errs;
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
  const set = (k: keyof BannsValues) => (e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...values, [k]: e.target.value });
  return (
    <div className="space-y-4 rounded-lg border p-3" style={{ borderColor: "#dce3e9" }}>
      <p className="text-xs font-bold" style={{ color: "#0D5C63" }}>திருமண அறிவிப்பு விவரம் / Banns details (தேதி = திருமண நாள் / date = wedding day)</p>
      {FIELDS.map((f) => (
        <div key={f.side} className="space-y-3">
          <BField ta={`${f.ta} பெயர்`} en={`${f.en} name`} required lang="tamil" error={errors[`${f.side}_name_ta`]}>
            <TamilTextInput value={values[`${f.side}_name_ta`]} onChange={set(`${f.side}_name_ta`)} />
          </BField>
          <BField ta={`${f.ta} பெற்றோர்`} en={`${f.en} parents`} required lang="tamil" error={errors[`${f.side}_parents_ta`]}>
            <TamilTextInput value={values[`${f.side}_parents_ta`]} onChange={set(`${f.side}_parents_ta`)} />
          </BField>
          <BField ta={`${f.ta} பங்கு`} en={`${f.en} parish`} required lang="tamil" error={errors[`${f.side}_parish_ta`]}>
            <TamilTextInput value={values[`${f.side}_parish_ta`]} onChange={set(`${f.side}_parish_ta`)} />
          </BField>
        </div>
      ))}
      <div className="text-xs space-y-2" style={{ color: "#596065" }}>
        <p className="font-bold">அறிவிப்பு நாட்கள் (1–3) / Banns reading dates (1–3)</p>
        {!wedding ? (
          <p className="text-slate-500">திருமண நாளைத் தேர்ந்தெடுக்கவும் / Choose the wedding date</p>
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
                  style={{ borderColor: "#dce3e9" }}
                >
                  நீக்கு / Remove
                </button>
              </div>
            ))}
            <div className="flex gap-2 flex-wrap">
              {readingDates.length < MAX_READINGS && (
                <button type="button" onClick={() => onReadingDates([...readingDates, ""])} className="px-3 py-1.5 rounded-lg border text-xs font-semibold" style={{ borderColor: "#dce3e9" }}>
                  + நாள் சேர் / Add a date
                </button>
              )}
              <button type="button" onClick={() => onReadingDates(bannsSundays(wedding))} className="px-3 py-1.5 rounded-lg border text-xs font-semibold" style={{ borderColor: "#dce3e9" }}>
                பரிந்துரை ஞாயிறுகள் / Use suggested Sundays
              </button>
            </div>
            {errors.reading_dates && <p role="alert" className="text-[11px]" style={{ color: "#b91c1c" }}>{errors.reading_dates}</p>}
            {readingDates.some((d) => d) && <p className="text-[11px] text-slate-500">{readingDates.filter(Boolean).map(formatDate).join(" · ")}</p>}
          </>
        )}
      </div>
    </div>
  );
}
