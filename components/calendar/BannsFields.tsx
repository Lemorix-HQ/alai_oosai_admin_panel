"use client";

import { TamilTextInput } from "@/components/ui/Field";
import { formatDate } from "@/lib/utils";
import { BField, NOT_TAMIL, TAMIL_RE } from "@/components/liturgy/shared";
import { READING_EN, READING_TA, bannsSundays } from "./categories";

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
  values, errors, wedding, onChange,
}: {
  values: BannsValues;
  errors: Record<string, string>;
  /** The wedding date, yyyy-mm-dd, or "" while unset. */
  wedding: string;
  onChange: (v: BannsValues) => void;
}) {
  const set = (k: keyof BannsValues) => (e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...values, [k]: e.target.value });
  const sundays = bannsSundays(wedding);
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
      <div className="text-xs" style={{ color: "#596065" }}>
        <p className="font-bold mb-1">அறிவிக்கும் ஞாயிறுகள் / Reading Sundays</p>
        {sundays.length === 0 ? (
          <p className="text-slate-500">திருமண நாளைத் தேர்ந்தெடுக்கவும் / Choose the wedding date</p>
        ) : (
          <ul className="space-y-0.5">
            {sundays.map((s, i) => (
              <li key={s}>{READING_TA[i]} / {READING_EN[i]} — <span className="font-mono">{formatDate(s)}</span></li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
