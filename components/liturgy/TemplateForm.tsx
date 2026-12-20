"use client";

import { useState } from "react";
import SlideOver from "@/components/ui/SlideOver";
import { TamilTextInput, TextInput } from "@/components/ui/Field";
import { useCreateIntentionTemplate, useIntentionReasons, useUpdateIntentionTemplate } from "@/hooks/useLiturgy";
import type { IntentionTemplate } from "@/src/types/liturgy";
import { BField, FormButtons, FormError, NOT_TAMIL, NO_REASON_WARNING, TAMIL_RE, optEdit } from "./shared";

/** Money is integer paise in the API; the box takes rupees and converts once, on submit. */
const toPaise = (rupees: string) => Math.round(Number(rupees) * 100);
const toRupees = (paise: number) => String(paise / 100);
const isWhole = (s: string, min: number, max?: number) =>
  s.trim() !== "" && Number.isInteger(Number(s)) && Number(s) >= min && (max === undefined || Number(s) <= max);

export default function TemplateForm({ open, template, onClose }: { open: boolean; template: IntentionTemplate | null; onClose: () => void }) {
  if (!open) return null;
  return <Inner key={template?._id ?? "new"} template={template} onClose={onClose} />;
}

function Inner({ template, onClose }: { template: IntentionTemplate | null; onClose: () => void }) {
  const create = useCreateIntentionTemplate();
  const update = useUpdateIntentionTemplate();
  const { data: reasonsRes } = useIntentionReasons();
  const [nameTa, setNameTa] = useState(template?.name_ta ?? "");
  const [nameEn, setNameEn] = useState(template?.name_en ?? "");
  const [names, setNames] = useState(String(template?.names_per_set ?? 1));
  const [price, setPrice] = useState(template ? toRupees(template.price_per_set) : "");
  const [maxSets, setMaxSets] = useState(String(template?.max_sets ?? 1));
  const [masses, setMasses] = useState(String(template?.masses_count ?? 1));
  const [cutoff, setCutoff] = useState(String(template?.cutoff_hours ?? 24));
  const [reasonIds, setReasonIds] = useState<string[]>(template?.reason_ids ?? []);
  const [active, setActive] = useState(template?.is_active ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const busy = create.isPending || update.isPending;

  const reasons = [...(reasonsRes?.data ?? [])].filter((r) => r.is_active || reasonIds.includes(r._id)).sort((a, b) => a.sort_order - b.sort_order);
  const toggleReason = (id: string) => setReasonIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!TAMIL_RE.test(nameTa)) errs.name_ta = NOT_TAMIL;
    if (!isWhole(names, 1)) errs.names = "1 அல்லது அதற்கு மேல் / 1 or more";
    if (!/^\d+(\.\d{1,2})?$/.test(price.trim()) || Number(price) < 0.01) errs.price = "சரியான தொகை (குறைந்தது ₹0.01, இரண்டு தசமம் வரை) / Valid amount, at least 0.01, up to 2 decimals";
    if (!isWhole(maxSets, 1)) errs.maxSets = "1 அல்லது அதற்கு மேல் / 1 or more";
    if (!isWhole(masses, 1, 60)) errs.masses = "1 முதல் 60 / 1 to 60";
    if (!isWhole(cutoff, 0)) errs.cutoff = "0 அல்லது அதற்கு மேல் / 0 or more";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setError(null);
    const payload = {
      name_ta: nameTa.trim(),
      name_en: optEdit(nameEn, !!template),
      names_per_set: Number(names),
      price_per_set: toPaise(price),
      max_sets: Number(maxSets),
      masses_count: Number(masses),
      reason_ids: reasonIds,
      cutoff_hours: Number(cutoff),
      is_active: active,
    };
    const res = template ? await update.mutateAsync({ id: template._id, payload }) : await create.mutateAsync(payload);
    if (res.success) onClose();
    else setError(res.message || "சேமிக்க இயலவில்லை / Could not save");
  }

  return (
    <SlideOver open title={template ? "வார்ப்புரு திருத்து / Edit template" : "புதிய வார்ப்புரு / New template"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <BField ta="பெயர்" en="Name in Tamil" required lang="tamil" error={errors.name_ta}>
          <TamilTextInput value={nameTa} onChange={(e) => setNameTa(e.target.value)} placeholder="ஒரு திருப்பலி" />
        </BField>
        <BField ta="ஆங்கிலப் பெயர்" en="Name in English" lang="english">
          <TextInput value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
        </BField>
        <div className="grid grid-cols-2 gap-3">
          <BField ta="ஒரு தொகுப்பில் பெயர்கள்" en="Names per set" required error={errors.names}>
            <TextInput value={names} onChange={(e) => setNames(e.target.value)} inputMode="numeric" />
          </BField>
          <BField ta="ஒரு தொகுப்பு விலை (₹)" en="Price per set (rupees)" required error={errors.price}>
            <TextInput value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="150" />
          </BField>
          <BField ta="அதிகபட்ச தொகுப்புகள்" en="Max sets" required error={errors.maxSets}>
            <TextInput value={maxSets} onChange={(e) => setMaxSets(e.target.value)} inputMode="numeric" />
          </BField>
          <BField ta="திருப்பலிகளின் எண்ணிக்கை" en="Number of Masses (1–60)" required error={errors.masses}>
            <TextInput value={masses} onChange={(e) => setMasses(e.target.value)} inputMode="numeric" />
          </BField>
          <BField ta="முன்கூட்டிய நேரம் (மணி)" en="Cut-off hours before Mass" required error={errors.cutoff}>
            <TextInput value={cutoff} onChange={(e) => setCutoff(e.target.value)} inputMode="numeric" />
          </BField>
        </div>

        <BField ta="அனுமதிக்கப்பட்ட கருத்து வகைகள்" en="Allowed reasons">
          <div className="space-y-1.5 border rounded-lg p-3" style={{ borderColor: "var(--outline-variant)" }}>
            {reasons.length === 0 && <p className="text-sm text-on-surface-variant">முதலில் கருத்து வகைகளைச் சேர்க்கவும் / Add reasons first</p>}
            {reasons.map((r) => (
              <label key={r._id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={reasonIds.includes(r._id)} onChange={() => toggleReason(r._id)} />
                <span>{r.name_ta}{r.name_en ? <span className="text-[11px] text-on-surface-variant"> / {r.name_en}</span> : null}{r.is_active ? "" : " (செயலற்றது / inactive)"}</span>
              </label>
            ))}
          </div>
          {reasonIds.length === 0 && (
            <p role="alert" className="text-xs font-medium mt-1" style={{ color: "var(--on-warning-container)" }}>
              {NO_REASON_WARNING} — இல்லாவிட்டால் செயலியில் பதிவு செய்ய முடியாது / without one it cannot be booked from the app
            </p>
          )}
        </BField>

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
          <span>செயலில் <span className="text-[11px] text-on-surface-variant">/ Active</span></span>
        </label>
        <FormError message={error} />
        <FormButtons busy={busy} onClose={onClose} />
      </form>
    </SlideOver>
  );
}
