"use client";

import { useState } from "react";
import PageShell from "@/components/ui/PageShell";
import SlideOver from "@/components/ui/SlideOver";
import Bi from "@/components/liturgy/Bi";
import { ActiveToggleButton, BField, EditButton, FormButtons, FormError, TAMIL_RE, NOT_TAMIL } from "@/components/liturgy/shared";
import { TamilTextInput, TextInput } from "@/components/ui/Field";
import NoAccess from "@/components/office/NoAccess";
import { KIND_LABEL } from "@/components/office/labels";
import { rupeesToPaise } from "@/components/office/money";
import { useServiceFees, useUpdateServiceFee } from "@/hooks/useOffice";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import { formatPaise } from "@/lib/utils";
import type { ServiceFee } from "@/types/office";

function FeeForm({ fee, onClose }: { fee: ServiceFee; onClose: () => void }) {
  const update = useUpdateServiceFee();
  const [rupees, setRupees] = useState(String(fee.amount / 100));
  const [nameTa, setNameTa] = useState(fee.name_ta);
  const [nameEn, setNameEn] = useState(fee.name_en ?? "");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const paise = rupeesToPaise(rupees);
    if (paise === null) return setError("தொகை சரியில்லை (எ.கா. 150 அல்லது 150.50) / Enter an amount like 150 or 150.50");
    if (!nameTa.trim() || !TAMIL_RE.test(nameTa)) return setError(NOT_TAMIL);
    setError(null);
    const res = await update.mutateAsync({ id: fee._id, payload: { amount: paise, name_ta: nameTa.trim(), name_en: nameEn.trim() || undefined } });
    if (!res.success) return setError(res.message);
    onClose();
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <BField ta="தொகை (₹)" en="Amount (₹)" required><TextInput inputMode="decimal" value={rupees} onChange={(e) => setRupees(e.target.value)} /></BField>
      <BField ta="பெயர் (தமிழ்)" en="Name (Tamil)" required lang="tamil"><TamilTextInput value={nameTa} onChange={(e) => setNameTa(e.target.value)} /></BField>
      <BField ta="பெயர் (ஆங்கிலம்)" en="Name (English)" lang="english"><TextInput value={nameEn} onChange={(e) => setNameEn(e.target.value)} /></BField>
      <FormError message={error} />
      <FormButtons busy={update.isPending} onClose={onClose} />
    </form>
  );
}

export default function OfficeFeesPage() {
  const { can } = useSession();
  const allowed = can(P.service.manage);
  const { data: res, isLoading } = useServiceFees(allowed);
  const update = useUpdateServiceFee();
  const [editing, setEditing] = useState<ServiceFee | null>(null);
  const [error, setError] = useState<string | null>(null);
  const title = "சேவைக் கட்டணங்கள் / Service fees";
  if (!allowed) return <NoAccess title={title} />;

  async function toggle(f: ServiceFee) {
    setError(null);
    const r = await update.mutateAsync({ id: f._id, payload: { is_active: !f.is_active } });
    if (!r.success) setError(r.message);
  }

  return (
    <PageShell title={title} subtitle="குடும்பங்கள் செலுத்தும் தொகை / What families pay for each service">
      {res && !res.success && <FormError message={res.message} />}
      <FormError message={error} />
      {isLoading && <p className="text-sm text-on-surface-variant">ஏற்றுகிறது… / Loading…</p>}
      <div className="bg-surface-container-lowest rounded-xl border overflow-x-auto" style={{ borderColor: "var(--outline-variant)" }}>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-on-surface-variant border-b" style={{ borderColor: "var(--outline-variant)" }}>
              {[["சேவை", "Service"], ["பெயர்", "Name"], ["தொகை", "Amount"], ["நிலை", "Status"], ["", ""]].map(([ta, en], i) => <th key={i} className="px-3 py-2 font-bold">{ta && <Bi ta={ta} en={en} />}</th>)}
            </tr>
          </thead>
          <tbody>
            {res?.data?.map((f) => (
              <tr key={f._id} className="border-b last:border-0" style={{ borderColor: "var(--outline-variant)" }}>
                <td className="px-3 py-2"><Bi ta={KIND_LABEL[f.kind]?.ta ?? f.kind} en={`${KIND_LABEL[f.kind]?.en ?? f.kind} · ${f.sub_kind}`} /></td>
                <td className="px-3 py-2"><Bi ta={f.name_ta} en={f.name_en} /></td>
                <td className="px-3 py-2 font-semibold">{formatPaise(f.amount)}</td>
                <td className="px-3 py-2">{f.is_active ? <Bi ta="செயலில்" en="Active" /> : <Bi ta="முடக்கம்" en="Inactive" />}</td>
                <td className="px-3 py-2"><div className="flex gap-2 justify-end"><EditButton onClick={() => setEditing(f)} /><ActiveToggleButton active={f.is_active} busy={update.isPending} onClick={() => toggle(f)} /></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <SlideOver open={Boolean(editing)} title="கட்டணம் திருத்து / Edit fee" onClose={() => setEditing(null)}>
        {editing && <FeeForm key={editing._id} fee={editing} onClose={() => setEditing(null)} />}
      </SlideOver>
    </PageShell>
  );
}
