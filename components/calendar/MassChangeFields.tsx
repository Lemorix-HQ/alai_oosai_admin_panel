"use client";

import { Select, TextInput } from "@/components/ui/Field";
import { useChurches } from "@/hooks/useChurches";
import { BField, TIME_RE } from "@/components/liturgy/shared";
import type { MassRule } from "@/src/types/liturgy";
import type { MassChangePayload } from "@/actions/calendar.actions";
import { patternFor, type MassChangeRepeat } from "@/src/lib/massPattern";

export interface MassChangeValues {
  on: boolean;
  time: string;
  /** '' = main church, else a substation id. */
  church: string;
  /** Blank = an extra Mass that replaces nothing; else the nth Mass of that day at that church. */
  ordinal: string;
  accepts: boolean;
  repeat: MassChangeRepeat;
  bookings: "move" | "keep" | "cancel";
}

export const NO_MASS_CHANGE: MassChangeValues = { on: false, time: "", church: "", ordinal: "", accepts: false, repeat: "once", bookings: "move" };

/** What the entry's live Mass-change rule says, for editing. */
export function massChangeValuesOf(rule: MassRule | undefined, fallbackAccepts: boolean): MassChangeValues {
  if (!rule?.change) return { ...NO_MASS_CHANGE, accepts: fallbackAccepts };
  const r = rule.change.replaces;
  const repeat = rule.pattern.type === "yearly_date" || rule.pattern.type === "yearly_nth" ? rule.pattern.type : "once";
  return {
    on: true,
    time: rule.change.time ?? "",
    church: (rule.change as { substation_id?: string | null }).substation_id ?? "",
    ordinal: r?.mass_ordinal ? String(r.mass_ordinal) : "",
    accepts: rule.accepts_intentions,
    repeat,
    bookings: "move",
  };
}

/** Problems with the block, keyed for the form's error map. */
export function validateMassChange(v: MassChangeValues): Record<string, string> {
  const errs: Record<string, string> = {};
  if (!v.on) return errs;
  if (!TIME_RE.test(v.time.trim())) errs.mc_time = "24 மணி HH:mm / 24-hour HH:mm";
  if (v.ordinal.trim() !== "" && (!Number.isInteger(Number(v.ordinal)) || Number(v.ordinal) < 1)) errs.mc_ordinal = "1 அல்லது அதற்கு மேல் / 1 or more";
  return errs;
}

/** The entry's Mass change as the API takes it. `bookings_action` only matters when a Mass is replaced. */
export function massChangePayload(v: MassChangeValues): MassChangePayload {
  const replaces = v.ordinal.trim()
    ? { church_scope: "one" as const, substation_id: v.church || null, mass_ordinal: Number(v.ordinal) }
    : null;
  return {
    time: v.time.trim(),
    substation_id: v.church || null,
    replaces,
    accepts_intentions: v.accepts,
    repeat: v.repeat,
    bookings_action: replaces ? v.bookings : "keep",
  };
}

/** The same change as a rule, so it can be previewed before the entry is saved. */
export function previewRuleOf(v: MassChangeValues, date: string, titleTa: string, entryId?: string) {
  const mc = massChangePayload(v);
  return {
    kind: "change" as const,
    selector: { church_scope: "all" as const },
    pattern: patternFor(date, v.repeat),
    accepts_intentions: v.accepts,
    reason_ta: titleTa,
    change: { time: mc.time, name_ta: titleTa, substation_id: mc.substation_id, replaces: mc.replaces },
    ...(entryId ? { calendar_entry_id: entryId } : {}),
  };
}

export default function MassChangeFields({
  values, errors, onChange, category,
}: { values: MassChangeValues; errors: Record<string, string>; onChange: (v: MassChangeValues) => void; category: string }) {
  const churches = (useChurches().data?.data ?? []).filter((c) => c.status === "active" && c.id);
  const set = (patch: Partial<MassChangeValues>) => onChange({ ...values, ...patch });
  const hint = category === "feast" || category === "sodality";

  return (
    <div className="rounded-lg border p-3 space-y-3" style={{ borderColor: "var(--outline-variant)" }}>
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={values.on} onChange={(e) => set({ on: e.target.checked, accepts: e.target.checked ? !hint : values.accepts })} />
        <span>இந்த நாளில் திருப்பலி மாறுகிறது <span className="text-[11px] font-normal text-on-surface-variant">/ A Mass changes on this day</span></span>
      </label>
      {values.on && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <BField ta="புதிய நேரம்" en="New time (24-hour)" required error={errors.mc_time}>
              <TextInput value={values.time} onChange={(e) => set({ time: e.target.value })} placeholder="17:45" maxLength={5} inputMode="numeric" />
            </BField>
            <BField ta="ஆலயம்" en="Church">
              <Select value={values.church} onChange={(e) => set({ church: e.target.value })}>
                <option value="">பங்கு ஆலயம் / Main church</option>
                {churches.map((c) => <option key={c.id} value={c.id!}>{c.name_ta}</option>)}
              </Select>
            </BField>
          </div>
          <BField ta="எந்தத் திருப்பலிக்குப் பதிலாக" en="Replaces which Mass of the day (blank = an extra Mass)" error={errors.mc_ordinal} hint="உதா: 2 = அந்த ஆலயத்தின் இரண்டாம் திருப்பலி / e.g. 2 = that church's second Mass">
            <TextInput value={values.ordinal} onChange={(e) => set({ ordinal: e.target.value })} inputMode="numeric" />
          </BField>
          <BField ta="எப்போதெல்லாம்" en="How often">
            <Select value={values.repeat} onChange={(e) => set({ repeat: e.target.value as MassChangeRepeat })}>
              <option value="once">இந்த நாள் மட்டும் / This day only</option>
              <option value="yearly_date">ஆண்டுதோறும் இதே தேதி / Every year on this date</option>
              <option value="yearly_nth">ஆண்டுதோறும் இதே கிழமை (எ.கா. ஆகஸ்ட் 2-ஆம் ஞாயிறு) / Every year on this weekday of the month</option>
            </Select>
          </BField>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={values.accepts} onChange={(e) => set({ accepts: e.target.checked })} />
            <span>இந்தத் திருப்பலியில் கருத்து ஏற்கப்படும் <span className="text-[11px] text-on-surface-variant">/ This Mass takes intentions</span></span>
          </label>
          {values.ordinal.trim() !== "" && (
            <BField ta="மாற்றப்படும் திருப்பலியில் ஏற்கனவே உள்ள கருத்துகள்" en="Intentions already booked on the Mass it replaces">
              <Select value={values.bookings} onChange={(e) => set({ bookings: e.target.value as MassChangeValues["bookings"] })}>
                <option value="move">புதிய திருப்பலிக்கு மாற்று / Move to the new Mass</option>
                <option value="keep">அப்படியே வை / Leave them</option>
                <option value="cancel">ரத்து செய்து பணம் திருப்பு / Cancel (refund due)</option>
              </Select>
            </BField>
          )}
        </div>
      )}
    </div>
  );
}
