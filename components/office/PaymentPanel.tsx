"use client";

import { useState } from "react";
import Bi from "@/components/liturgy/Bi";
import { BField, FormError } from "@/components/liturgy/shared";
import { TextInput } from "@/components/ui/Field";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useMarkRequestPaid, useRefundDone, useResetPayment } from "@/hooks/useOffice";
import { formatDateTime, formatPaise } from "@/lib/utils";
import { FEE_STATUS, PAYMENT_STATUS } from "./labels";
import type { RequestReaderView, RequestStaffView } from "@/types/office";

const btn = "px-4 py-2.5 rounded-lg text-sm font-bold disabled:opacity-50";
const amber = { backgroundColor: "var(--primary)", color: "var(--on-primary)" };

/** Fee and payment state for one request. Always the server's copy, never a guess. */
export default function PaymentPanel({ request, canManage }: { request: RequestStaffView | RequestReaderView; canManage: boolean }) {
  const fee = request.fee;
  const staff = "_id" in request ? request : null;
  const id = staff ? staff._id : (request as RequestReaderView).id;
  const markPaid = useMarkRequestPaid();
  const refund = useRefundDone();
  const reset = useResetPayment();
  const [receipt, setReceipt] = useState("");
  const [reference, setReference] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!fee) return <p className="text-sm text-on-surface-variant">கட்டணம் இல்லை / No fee</p>;
  const fs = FEE_STATUS[fee.status];

  async function run<R extends { success: boolean; message: string }>(p: Promise<R>, then?: () => void) {
    setError(null);
    const res = await p;
    if (!res.success) return setError(res.message);
    then?.();
  }
  const pay = staff?.payment;
  const resettable = canManage && pay && ["pending", "failed"].includes(pay.status) && fee.status !== "paid";

  return (
    <div className="space-y-3 text-sm">
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
        <span className="text-xl font-bold" style={{ color: "var(--primary)" }}>{formatPaise(fee.amount)}</span>
        <span className="font-semibold"><Bi ta={fs?.ta ?? fee.status} en={fs?.en} /></span>
        {fee.method && <span className="text-on-surface-variant">{fee.method === "online" ? "ஆன்லைன் / Online" : "அலுவலகம் / Office"}</span>}
        {fee.receipt_number && <span>ரசீது / Receipt: <b>{fee.receipt_number}</b></span>}
        {fee.paid_at && <span className="text-on-surface-variant">{formatDateTime(fee.paid_at)}</span>}
      </div>
      {staff?.fee.waiver?.reason_ta && <p className="text-on-surface-variant">விலக்கு காரணம் / Waiver reason: {staff.fee.waiver.reason_ta}</p>}
      {pay && <p className="text-xs text-on-surface-variant">இணையவழி நிலை / Online payment: {PAYMENT_STATUS[pay.status] ? `${PAYMENT_STATUS[pay.status].ta} / ${PAYMENT_STATUS[pay.status].en}` : pay.status}{pay.failure_reason ? ` — ${pay.failure_reason}` : ""}</p>}

      {staff?.refund_due && (
        <div className="rounded-lg p-3 space-y-2" style={{ backgroundColor: "var(--error-container)", color: "var(--on-error-container)" }}>
          <p className="font-bold"><Bi ta="இந்தக் கோரிக்கைக்கு பணம் திருப்பித் தர வேண்டும்" en="Money is owed back on this request" /></p>
          {canManage && (
            <div className="flex flex-col sm:flex-row gap-2 sm:items-end">
              <BField ta="குறிப்பு எண்" en="Reference"><TextInput value={reference} onChange={(e) => setReference(e.target.value)} /></BField>
              <button type="button" disabled={!reference.trim() || refund.isPending} className={btn} style={amber}
                onClick={() => run(refund.mutateAsync({ id, reference: reference.trim() }), () => setReference(""))}>
                <Bi ta="திருப்பியாயிற்று" en="Mark refunded" />
              </button>
            </div>
          )}
        </div>
      )}
      {staff?.refund?.at && <p className="text-xs text-on-surface-variant">திருப்பியது / Refunded: {staff.refund.reference} · {formatDateTime(staff.refund.at)}</p>}

      {canManage && fee.status === "due" && (
        <div className="flex flex-col sm:flex-row gap-2 sm:items-end">
          <BField ta="ரசீது எண்" en="Receipt number" required><TextInput value={receipt} onChange={(e) => setReceipt(e.target.value)} /></BField>
          <button type="button" disabled={!receipt.trim() || markPaid.isPending} className={btn} style={amber}
            onClick={() => run(markPaid.mutateAsync({ id, receipt_number: receipt.trim() }), () => setReceipt(""))}>
            <Bi ta="செலுத்தப்பட்டது எனக் குறி" en="Mark paid" />
          </button>
        </div>
      )}
      {resettable && (
        <ConfirmDialog
          trigger={<button type="button" className="px-3 py-1.5 rounded-lg border text-xs font-semibold" style={{ borderColor: "var(--outline-variant)", color: "var(--on-surface-variant)" }}><Bi ta="பணம் செலுத்தலை மீட்டமை" en="Reset payment" /></button>}
          title="பணம் செலுத்தலை மீட்டமைக்கவா? / Reset payment?"
          message="நிலுவையிலுள்ள இணையவழி ஆர்டர் நீக்கப்படும்; அடுத்த முறை புதிய ஆர்டர் உருவாகும். / The unpaid online order is retired; the family's next pay opens a fresh one."
          tone="primary"
          confirmLabel="மீட்டமை / Reset"
          onConfirm={async () => { await run(reset.mutateAsync(id)); }}
        />
      )}
      <FormError message={error} />
    </div>
  );
}
