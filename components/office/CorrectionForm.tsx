"use client";

import { useState } from "react";
import Link from "next/link";
import Bi from "@/components/liturgy/Bi";
import { BField, FormError, TAMIL_RE } from "@/components/liturgy/shared";
import { DateInput, Select, TextArea, TextInput } from "@/components/ui/Field";
import { useRaiseCorrection } from "@/hooks/useOffice";
import { CORRECTABLE_FIELDS, correctionLabel, correctionValueError, SEX_OPTIONS } from "@/src/lib/correction-fields";
import { formatIfDate } from "@/lib/utils";
import type { OpenCorrection, RegisterEntryRow, RegisterType } from "@/types/office";

const LATIN_RE = /[A-Za-z]/;
const MAX_REASON = 500;
const btn = "px-4 py-2.5 rounded-lg text-sm font-bold disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary";

/** The field to preset for a missing English name: the first name on the entry with no Latin letter. */
export function englishNameField(type: RegisterType, entry: Record<string, unknown>): string {
  const bare = (k: string) => !(typeof entry[k] === "string" && LATIN_RE.test(entry[k] as string));
  if (type === "marriage") return bare("groom_name") ? "groom_name" : "bride_name";
  return "person_name";
}

function currentText(v: unknown): string {
  if (v === undefined || v === null || v === "") return "—";
  return formatIfDate(String(v));
}

/**
 * Propose a correction to one field of a register entry. `current` is the entry as the entry-read
 * returns it, corrections already applied, so what is shown as "now" is what a certificate prints.
 */
export default function CorrectionForm({
  entryId, registerType, current, presetField, openCorrections, onDone, onCancel,
}: {
  entryId: string;
  registerType: RegisterType;
  current: RegisterEntryRow | Record<string, unknown>;
  presetField?: string;
  openCorrections?: OpenCorrection[];
  onDone: () => void;
  onCancel: () => void;
}) {
  const raise = useRaiseCorrection();
  const fields = CORRECTABLE_FIELDS[registerType] ?? [];
  const first = presetField && fields.some(([f]) => f === presetField) ? presetField : "";
  const [field, setField] = useState(first);
  const [value, setValue] = useState("");
  const [reasonEn, setReasonEn] = useState("");
  const [reasonTa, setReasonTa] = useState("");
  const [error, setError] = useState<string | null>(null);

  const kind = fields.find(([f]) => f === field)?.[1];
  const open = (openCorrections ?? []).filter((o) => o.field === field);
  const v = value.trim();
  const valueErr = correctionValueError(field, kind, value);
  const cur = (current as Record<string, unknown>)[field];
  const unchanged = Boolean(kind) && v !== "" && cur !== undefined && cur !== null &&
    (kind === "int" ? Number(v) === Number(cur) : kind === "day" ? v === String(cur).slice(0, 10) : v === String(cur).trim());
  const reasonEnErr = reasonEn && !LATIN_RE.test(reasonEn) ? "ஆங்கிலத்தில் எழுதவும் / Write in English" : null;
  const reasonTaErr = reasonTa && !TAMIL_RE.test(reasonTa) ? "தமிழில் எழுதவும் / Write in Tamil" : null;
  const valid = Boolean(kind) && v !== "" && !valueErr && LATIN_RE.test(reasonEn) && TAMIL_RE.test(reasonTa) &&
    reasonEn.trim().length <= MAX_REASON && reasonTa.trim().length <= MAX_REASON && open.length === 0 && !unchanged;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || raise.isPending) return;
    setError(null);
    const res = await raise.mutateAsync({
      entry_id: entryId, field,
      new_value: kind === "int" ? Number(v) : v,
      reason_en: reasonEn.trim(), reason_ta: reasonTa.trim(),
    }).catch(() => ({ success: false, message: "தொடர்பு பிழை / Could not reach the server" }));
    if (!res.success) return setError(res.message);
    onDone();
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border p-3" style={{ borderColor: "var(--outline-variant)" }} aria-label="திருத்தம் முன்மொழி / Propose a correction">
      <h3 className="text-sm font-bold" style={{ color: "var(--primary)" }}><Bi ta="திருத்தம் முன்மொழி" en="Propose a correction" /></h3>
      <BField ta="புலம்" en="Field" required>
        <Select value={field} onChange={(e) => { setField(e.target.value); setValue(""); setError(null); }}>
          <option value="">தேர்ந்தெடுக்கவும் / Choose…</option>
          {fields.map(([f]) => { const l = correctionLabel(f); return <option key={f} value={f}>{l.ta} / {l.en}</option>; })}
        </Select>
      </BField>

      {field && (
        <p className="text-sm text-on-surface-variant break-words">
          தற்போதைய மதிப்பு / Current value: <b className="text-on-surface">{currentText((current as Record<string, unknown>)[field])}</b>
        </p>
      )}

      {open.length > 0 && (
        <p role="alert" className="text-sm px-3 py-2 rounded-lg" style={{ backgroundColor: "var(--warning-container)", color: "var(--on-warning-container)" }}>
          இந்தப் புலத்துக்கு ஏற்கெனவே ஒரு கோரிக்கை நிலுவையில் உள்ளது / A request for this field is already open.{" "}
          <Link href="/office/registers/corrections" className="underline font-bold">திருத்தங்கள் / Corrections</Link>
        </p>
      )}

      {kind && (
        <BField ta="புதிய மதிப்பு" en="New value" required lang={kind === "tamil" ? "tamil" : undefined} error={valueErr ? `${valueErr}` : null}>
          {kind === "day" ? <DateInput value={value} onValueChange={setValue} />
            : kind === "sex" ? (
              <Select value={value} onChange={(e) => setValue(e.target.value)}>
                <option value="">தேர்ந்தெடுக்கவும் / Choose…</option>
                {SEX_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.ta} / {o.en}</option>)}
              </Select>
            )
            : kind === "int" ? <TextInput inputMode="numeric" maxLength={3} value={value} onChange={(e) => setValue(e.target.value.replace(/\D/g, ""))} />
            : kind === "longtext" ? <TextArea rows={3} maxLength={500} value={value} onChange={(e) => setValue(e.target.value)} />
            : <TextInput maxLength={200} value={value} onChange={(e) => setValue(e.target.value)} />}
        </BField>
      )}

      {unchanged && (
        <p className="text-xs text-on-surface-variant">
          புதிய மதிப்பு தற்போதைய மதிப்பே; மாற்றி உள்ளிடவும் / The new value is the same as the current one; enter a different value.
        </p>
      )}

      <BField ta="காரணம் (தமிழ்)" en="Reason (Tamil)" required lang="tamil" error={reasonTaErr}>
        <TextArea rows={2} maxLength={MAX_REASON} value={reasonTa} onChange={(e) => setReasonTa(e.target.value)} />
      </BField>
      <BField ta="காரணம் (ஆங்கிலம்)" en="Reason (English)" required lang="english" error={reasonEnErr}>
        <TextArea rows={2} maxLength={MAX_REASON} value={reasonEn} onChange={(e) => setReasonEn(e.target.value)} />
      </BField>

      <FormError message={error} />
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={!valid || raise.isPending} className={btn} style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
          <Bi ta={raise.isPending ? "அனுப்புகிறது…" : "முன்மொழி"} en={raise.isPending ? "Sending…" : "Propose"} />
        </button>
        <button type="button" disabled={raise.isPending} onClick={onCancel} className={`${btn} border border-outline-variant text-on-surface`}>
          <Bi ta="ரத்து" en="Cancel" />
        </button>
      </div>
    </form>
  );
}
