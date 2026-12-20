"use client";

import { useState } from "react";
import Bi from "@/components/liturgy/Bi";
import { BField, FormError, NOT_TAMIL, TAMIL_RE } from "@/components/liturgy/shared";
import { TamilTextInput } from "@/components/ui/Field";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useRevokeCertificate } from "@/hooks/useOffice";
import type { FeeWaiver } from "@/actions/office.actions";
import type { RequestStaffView } from "@/types/office";

const btn = "px-4 py-2.5 rounded-lg text-sm font-bold disabled:opacity-50";
const amber = { backgroundColor: "var(--primary)", color: "var(--on-primary)" };

/** The waiver the server asks for when the fee is still due: a tick and a reason in Tamil. */
export function useWaiver(request: RequestStaffView) {
  const due = request.fee?.status === "due";
  const [waive, setWaive] = useState(false);
  const [reason, setReason] = useState("");
  const ready = !due || (waive && TAMIL_RE.test(reason));
  const payload: FeeWaiver = due && waive ? { waive_fee: true, waive_reason_ta: reason.trim() } : {};
  const field = due ? (
    <div className="rounded-lg border p-3 space-y-2" style={{ borderColor: "color-mix(in srgb, var(--warning) 55%, transparent)", backgroundColor: "var(--warning-container)" }}>
      <p className="text-sm font-semibold"><Bi ta="கட்டணம் இன்னும் செலுத்தப்படவில்லை" en="The fee is still due: take payment, or waive it" /></p>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={waive} onChange={(e) => setWaive(e.target.checked)} />
        <Bi ta="கட்டணத்தைத் தள்ளுபடி செய்" en="Waive the fee" />
      </label>
      {waive && (
        <BField ta="தள்ளுபடிக்கான காரணம் (தமிழ்)" en="Waiver reason (Tamil)" required lang="tamil" error={reason && !TAMIL_RE.test(reason) ? NOT_TAMIL : null}>
          <TamilTextInput maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
        </BField>
      )}
    </div>
  ) : null;
  return { due, ready, payload, field };
}

/** Revoke an issued document: a reason in Tamil, then a confirmation. Canonical letters are the priest's alone. */
export function RevokeControl({ certificateId, onlyPriest, allowed, onDone }: { certificateId: string; onlyPriest: boolean; allowed: boolean; onDone?: () => void }) {
  const revoke = useRevokeCertificate();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const why = !allowed
    ? onlyPriest ? "இதைப் பங்குத்தந்தை மட்டுமே ரத்து செய்யலாம் / Only the parish priest may revoke this letter" : "ரத்து செய்ய அனுமதி இல்லை / You may not revoke"
    : null;
  return (
    <div className="space-y-2">
      <BField ta="ரத்துக்கான காரணம் (தமிழ்)" en="Reason (Tamil)" required lang="tamil" error={reason && !TAMIL_RE.test(reason) ? NOT_TAMIL : null}>
        <TamilTextInput maxLength={500} value={reason} disabled={!allowed} onChange={(e) => setReason(e.target.value)} />
      </BField>
      {why && <p className="text-xs" style={{ color: "var(--on-error-container)" }}>{why}</p>}
      <ConfirmDialog
        trigger={
          <button type="button" disabled={!allowed || !TAMIL_RE.test(reason) || revoke.isPending} title={why ?? undefined}
            className={btn} style={{ border: "1px solid color-mix(in srgb, var(--error) 45%, transparent)", color: "var(--on-error-container)", backgroundColor: "var(--surface-container-lowest)" }}>
            <Bi ta="ரத்து செய்" en="Revoke" />
          </button>
        }
        title="ஆவணத்தை ரத்து செய்யவா? / Revoke this document?"
        message="ரத்துச் செய்தால் சரிபார்ப்பு பக்கம் செல்லாது எனக் காட்டும்; திருத்திய ஆவணம் மீண்டும் வழங்கலாம். / The verify page will show it as invalid; a corrected one can be issued afterwards."
        confirmLabel="ரத்து செய் / Revoke"
        onConfirm={async () => {
          setError(null);
          const res = await revoke.mutateAsync({ certificateId, reason_ta: reason.trim() });
          if (!res.success) { setError(res.message); return; }
          setReason("");
          onDone?.();
        }}
      />
      <FormError message={error} />
    </div>
  );
}

export { btn as issueBtn, amber as issueAmber };
