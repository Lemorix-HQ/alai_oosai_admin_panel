"use client";

import { useState } from "react";
import SlideOver from "@/components/ui/SlideOver";
import { Select, TamilTextInput, TextInput } from "@/components/ui/Field";
import { formatDate, formatPaise } from "@/lib/utils";
import { useFamilies, useMembers } from "@/hooks/useFamilies";
import { useCreateOfficeIntention, useIntentionReasons, useIntentionTemplates } from "@/hooks/useLiturgy";
import type { Family, Member } from "@/src/types";
import type { CalendarMass } from "@/src/types/liturgy";
import Bi from "./Bi";
import { BField, FormButtons, FormError, NOT_TAMIL, TAMIL_RE, opt } from "./shared";

export interface Slot { member_id?: string; name_ta: string; name_en: string }
export const blank = (): Slot => ({ name_ta: "", name_en: "" });

/** The census keeps a member's Tamil name in `name` for most people, so pick by script, not by column. */
function namesOf(m: Member): { ta: string; en: string } {
  const all = [m.name_ta, m.name].filter((x): x is string => !!x);
  return { ta: all.find((x) => TAMIL_RE.test(x)) ?? "", en: all.find((x) => !TAMIL_RE.test(x)) ?? "" };
}

export default function OfficeBookingForm({ mass, onClose }: { mass: CalendarMass; onClose: () => void }) {
  return <Inner key={`${mass.date}-${mass.slot_id ?? mass.exception_id}`} mass={mass} onClose={onClose} />;
}

function Inner({ mass, onClose }: { mass: CalendarMass; onClose: () => void }) {
  const create = useCreateOfficeIntention();
  const { data: tplRes } = useIntentionTemplates();
  const { data: reasonRes } = useIntentionReasons();
  const [templateId, setTemplateId] = useState("");
  const [reasonId, setReasonId] = useState("");
  const [sets, setSets] = useState(1);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [requester, setRequester] = useState("");
  const [phone, setPhone] = useState("");
  const [family, setFamily] = useState<{ id: string; label: string } | null>(null);
  const [receipt, setReceipt] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const templates = (tplRes?.data ?? []).filter((t) => t.is_active);
  const template = templates.find((t) => t._id === templateId) ?? null;
  const reasons = (reasonRes?.data ?? [])
    .filter((r) => r.is_active && template?.reason_ids.includes(r._id))
    .sort((a, b) => a.sort_order - b.sort_order);
  const count = template ? sets * template.names_per_set : 0;
  const slotAt = (i: number): Slot => slots[i] ?? blank();
  const setSlot = (i: number, s: Slot) => setSlots((cur) => {
    const next = [...cur];
    while (next.length <= i) next.push(blank());
    next[i] = s;
    return next;
  });

  function pickTemplate(id: string) {
    setTemplateId(id);
    setSets(1);
    setReasonId("");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!template) return setErrors({ template: "வார்ப்புருவைத் தேர்ந்தெடுக்கவும் / Choose a template" });
    const errs: Record<string, string> = {};
    if (!reasonId) errs.reason = "கருத்து வகை தேவை / Choose a reason";
    // The backend takes 1 to `count` names, so only the first is mandatory.
    const filled: Slot[] = [];
    for (let i = 0; i < count; i++) {
      const s = slotAt(i);
      if (i === 0 || s.name_ta.trim() || s.name_en.trim() || s.member_id) {
        if (!TAMIL_RE.test(s.name_ta)) errs[`name${i}`] = NOT_TAMIL;
        filled.push(s);
      }
    }
    if (!TAMIL_RE.test(requester)) errs.requester = NOT_TAMIL;
    if (!receipt.trim()) errs.receipt = "ரசீது எண் தேவை / Paper receipt number required";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setError(null);
    const res = await create.mutateAsync({
      date: mass.date.slice(0, 10),
      slot_id: mass.slot_id ?? undefined,
      exception_id: mass.slot_id ? undefined : mass.exception_id ?? undefined,
      template_id: template._id,
      reason_id: reasonId,
      sets,
      names: filled.map((s) => ({ member_id: s.member_id, name_ta: s.name_ta.trim(), name_en: opt(s.name_en) })),
      requested_by_name_ta: requester.trim(),
      requested_by_phone: opt(phone),
      family_id: family?.id,
      receipt_number: receipt.trim(),
    });
    if (res.success) onClose();
    else if (res.message?.startsWith("Duplicate value")) setError("இந்த ரசீது எண் ஏற்கனவே பயன்படுத்தப்பட்டது / This receipt number is already used");
    else setError(res.message || "பதிவு செய்ய இயலவில்லை / Could not book");
  }

  return (
    <SlideOver open title="அலுவலகப் பதிவு / Office booking" description={`${formatDate(mass.date)} · ${mass.time} · ${mass.name_ta}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <BField ta="வார்ப்புரு" en="Template" required error={errors.template}>
          <Select value={templateId} onChange={(e) => pickTemplate(e.target.value)}>
            <option value="">—</option>
            {templates.map((t) => <option key={t._id} value={t._id}>{t.name_ta} · {formatPaise(t.price_per_set)}</option>)}
          </Select>
        </BField>

        {template && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <BField ta="கருத்து வகை" en="Reason" required error={errors.reason}>
                <Select value={reasonId} onChange={(e) => setReasonId(e.target.value)}>
                  <option value="">—</option>
                  {reasons.map((r) => <option key={r._id} value={r._id}>{r.name_ta}{r.name_en ? ` / ${r.name_en}` : ""}</option>)}
                </Select>
              </BField>
              <BField ta="தொகுப்புகள்" en="Sets" required hint={`${formatPaise(template.price_per_set * sets)}`}>
                <Select value={sets} onChange={(e) => setSets(Number(e.target.value))}>
                  {Array.from({ length: template.max_sets }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
                </Select>
              </BField>
            </div>
            {template.masses_count > 1 && (
              <p className="text-xs font-semibold" style={{ color: "var(--primary)" }}>
                {template.masses_count} நாட்கள் தொடர்ந்து / {template.masses_count} consecutive days from {formatDate(mass.date)}
              </p>
            )}
            {reasons.length === 0 && <p className="text-xs" style={{ color: "var(--on-warning-container)" }}>இந்த வார்ப்புருவுக்கு கருத்து வகை இல்லை / This template has no reasons</p>}

            <fieldset className="space-y-3">
              <legend className="text-xs font-bold" style={{ color: "var(--on-surface-variant)" }}>
                <Bi ta={`பெயர்கள் — அதிகபட்சம் ${count}, குறைந்தது 1`} en={`Names — up to ${count}, at least 1`} />
              </legend>
              <p className="text-xs text-on-surface-variant">
                ஒரு பெயர் மட்டும் போதும்; கட்டணம் தொகுப்புக்கு, பெயர்களின் எண்ணிக்கைக்கு அல்ல. / One name is enough; the price is per set, not per name.
              </p>
              {Array.from({ length: count }, (_, i) => (
                <NameSlot key={i} index={i} slot={slotAt(i)} error={errors[`name${i}`]} onChange={(s) => setSlot(i, s)} />
              ))}
            </fieldset>
          </>
        )}

        <hr style={{ borderColor: "var(--outline-variant)" }} />
        <BField ta="கோருபவர் பெயர்" en="Requester name in Tamil" required lang="tamil" error={errors.requester}>
          <TamilTextInput value={requester} onChange={(e) => setRequester(e.target.value)} />
        </BField>
        <BField ta="தொலைபேசி" en="Phone">
          <TextInput value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" maxLength={20} />
        </BField>
        <FamilyPicker value={family} onChange={setFamily} />
        <BField ta="காகித ரசீது எண்" en="Paper receipt number" required error={errors.receipt}>
          <TextInput value={receipt} onChange={(e) => setReceipt(e.target.value)} maxLength={50} />
        </BField>
        <FormError message={error} />
        <FormButtons busy={create.isPending} onClose={onClose} />
      </form>
    </SlideOver>
  );
}

/** One name: typed (Tamil, optional English) or taken from the parish register. */
export function NameSlot({ index, slot, error, onChange }: { index: number; slot: Slot; error?: string; onChange: (s: Slot) => void }) {
  const [q, setQ] = useState("");
  const [searching, setSearching] = useState(false);
  const { data, isFetching } = useMembers({ q, limit: "6" }, { enabled: searching && q.trim().length >= 2 });
  const rows = data?.data?.rows ?? [];
  const linked = !!slot.member_id;

  return (
    <div className="space-y-1.5 rounded-lg border p-2.5" style={{ borderColor: "var(--outline-variant)" }}>
      {/* Only the first name is needed; the others are for when the family gives more. */}
      <BField ta={`பெயர் ${index + 1}`} en={index === 0 ? "Name in Tamil" : "Name in Tamil (optional)"} required={index === 0} lang="tamil" error={error}>
        <TamilTextInput value={slot.name_ta} disabled={linked && TAMIL_RE.test(slot.name_ta)} onChange={(e) => onChange({ ...slot, name_ta: e.target.value })} />
      </BField>
      <BField ta="ஆங்கிலப் பெயர்" en="Name in English" lang="english">
        <TextInput value={slot.name_en} disabled={linked && !!slot.name_en} onChange={(e) => onChange({ ...slot, name_en: e.target.value })} />
      </BField>
      {linked ? (
        <button type="button" onClick={() => onChange(blank())} className="text-xs font-semibold" style={{ color: "var(--on-error-container)" }}>
          பங்கு உறுப்பினர் இணைப்பு நீக்கு / Unlink parish member
        </button>
      ) : searching ? (
        <div className="space-y-1">
          <TextInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="உறுப்பினர் தேடு / Search members" aria-label="Search members" />
          {isFetching && <p className="text-xs text-on-surface-variant">…</p>}
          {data && !data.success && <p className="text-xs" style={{ color: "var(--on-warning-container)" }}>{data.message || "தேட இயலவில்லை / Search unavailable"}</p>}
          <ul className="divide-y border rounded-lg" style={{ borderColor: "var(--outline-variant)" }}>
            {rows.map((m) => {
              const n = namesOf(m);
              const fam = typeof m.family_id === "string" ? "" : m.family_id?.family_code ?? "";
              return (
                <li key={m._id}>
                  <button
                    type="button"
                    className="w-full text-left px-2.5 py-1.5 text-sm hover:bg-surface-container-low"
                    onClick={() => { onChange({ member_id: m._id, name_ta: n.ta, name_en: n.en }); setSearching(false); setQ(""); }}
                  >
                    {n.ta || m.name}{m.status === "deceased" && <span className="ml-1 text-xs font-semibold" style={{ color: "var(--on-error-container)" }}>† இறந்தவர் / deceased</span>} {n.en && <span className="text-xs text-on-surface-variant">{n.en}</span>} <span className="text-xs text-outline">{fam}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <button type="button" onClick={() => { setSearching(false); setQ(""); }} className="text-xs font-semibold text-on-surface-variant">மூடு / Close search</button>
        </div>
      ) : (
        <button type="button" onClick={() => setSearching(true)} className="text-xs font-semibold" style={{ color: "var(--primary)" }}>
          பங்கு உறுப்பினரைத் தேடு / Find a parish member
        </button>
      )}
    </div>
  );
}

/** Optional: a non-parishioner is booked with no family. */
function FamilyPicker({ value, onChange }: { value: { id: string; label: string } | null; onChange: (v: { id: string; label: string } | null) => void }) {
  const [q, setQ] = useState("");
  const { data, isFetching } = useFamilies({ q, limit: "6" }, { enabled: q.trim().length >= 2 });
  const rows: Family[] = data?.data?.rows ?? [];
  return (
    <BField ta="குடும்பம் (விருப்பம்)" en="Family (optional — leave empty for a non-parishioner)">
      {value ? (
        <div className="flex items-center justify-between px-3 py-2 rounded-lg border text-sm" style={{ borderColor: "var(--outline-variant)" }}>
          <span>{value.label}</span>
          <button type="button" onClick={() => onChange(null)} className="text-xs font-semibold" style={{ color: "var(--on-error-container)" }}>நீக்கு / Remove</button>
        </div>
      ) : (
        <div className="space-y-1">
          <TextInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="குடும்பக் குறியீடு அல்லது பெயர் / Family code or name" />
          {isFetching && <p className="text-xs text-on-surface-variant">…</p>}
          {data && !data.success && <p className="text-xs" style={{ color: "var(--on-warning-container)" }}>{data.message || "தேட இயலவில்லை / Search unavailable"}</p>}
          {rows.length > 0 && (
            <ul className="divide-y border rounded-lg" style={{ borderColor: "var(--outline-variant)" }}>
              {rows.map((f) => {
                const head = typeof f.head_member_id === "object" && f.head_member_id ? f.head_member_id.name_ta || f.head_member_id.name : "";
                const label = `${f.family_code}${head ? ` · ${head}` : ""}`;
                return (
                  <li key={f._id}>
                    <button type="button" className="w-full text-left px-2.5 py-1.5 text-sm hover:bg-surface-container-low" onClick={() => { onChange({ id: f._id, label }); setQ(""); }}>{label}</button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </BField>
  );
}
