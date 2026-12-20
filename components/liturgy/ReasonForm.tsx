"use client";

import { useState } from "react";
import SlideOver from "@/components/ui/SlideOver";
import { TamilTextInput, TextInput } from "@/components/ui/Field";
import { useCreateIntentionReason, useUpdateIntentionReason } from "@/hooks/useLiturgy";
import type { IntentionReason } from "@/src/types/liturgy";
import { BField, FormButtons, FormError, NOT_TAMIL, TAMIL_RE, optEdit } from "./shared";

export default function ReasonForm({ open, reason, onClose }: { open: boolean; reason: IntentionReason | null; onClose: () => void }) {
  if (!open) return null;
  return <Inner key={reason?._id ?? "new"} reason={reason} onClose={onClose} />;
}

function Inner({ reason, onClose }: { reason: IntentionReason | null; onClose: () => void }) {
  const create = useCreateIntentionReason();
  const update = useUpdateIntentionReason();
  const [nameTa, setNameTa] = useState(reason?.name_ta ?? "");
  const [nameEn, setNameEn] = useState(reason?.name_en ?? "");
  const [order, setOrder] = useState(String(reason?.sort_order ?? 0));
  const [active, setActive] = useState(reason?.is_active ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const busy = create.isPending || update.isPending;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!TAMIL_RE.test(nameTa)) errs.name_ta = NOT_TAMIL;
    if (!Number.isInteger(Number(order)) || order.trim() === "") errs.order = "முழு எண் / Whole number";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setError(null);
    const payload = { name_ta: nameTa.trim(), name_en: optEdit(nameEn, !!reason), sort_order: Number(order), is_active: active };
    const res = reason ? await update.mutateAsync({ id: reason._id, payload }) : await create.mutateAsync(payload);
    if (res.success) onClose();
    else setError(res.message || "சேமிக்க இயலவில்லை / Could not save");
  }

  return (
    <SlideOver open title={reason ? "கருத்து வகை திருத்து / Edit reason" : "புதிய கருத்து வகை / New reason"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <BField ta="பெயர்" en="Name in Tamil" required lang="tamil" error={errors.name_ta}>
          <TamilTextInput value={nameTa} onChange={(e) => setNameTa(e.target.value)} placeholder="நன்றி" />
        </BField>
        <BField ta="ஆங்கிலப் பெயர்" en="Name in English" lang="english">
          <TextInput value={nameEn} onChange={(e) => setNameEn(e.target.value)} placeholder="Thanksgiving" />
        </BField>
        <BField ta="வரிசை எண்" en="Sort order" error={errors.order}>
          <TextInput value={order} onChange={(e) => setOrder(e.target.value)} inputMode="numeric" />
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
