"use client";

import Bi from "@/components/liturgy/Bi";
import { formatDate, formatPaise, todayIST } from "@/lib/utils";
import { FEE_STATUS, KIND_LABEL, requestNo } from "./labels";
import type { RequestStaffView } from "@/types/office";

/** Only the slip prints: the shell, sidebar and everything else on the page are hidden. */
export const SLIP_PRINT_CSS = `
.slip { font-family: "Noto Sans Tamil", "Latha", "Tamil Sangam MN", "Nirmala UI", Inter, sans-serif; }
@media print {
  @page { size: A5; margin: 12mm; }
  aside, header, .no-print { display: none !important; }
  main > div > :not(.slip) { display: none !important; }
  main { margin: 0 !important; padding: 0 !important; min-height: 0 !important; }
  body, main > div { background: var(--surface-container-lowest) !important; padding: 0 !important; min-height: 0 !important; }
  .slip { border: 0 !important; box-shadow: none !important; }
}
`;

/** A numbered acknowledgement for the person at the counter. User text is rendered as text only. */
export default function AckSlip({ request, parishName }: { request: RequestStaffView; parishName?: string | null }) {
  const fee = request.fee;
  const fs = FEE_STATUS[fee?.status ?? "none"];
  return (
    <div className="force-light slip bg-surface-container-lowest rounded-xl border p-6 max-w-md space-y-3" style={{ borderColor: "var(--outline-variant)" }}>
      <style>{SLIP_PRINT_CSS}</style>
      {parishName && <div className="text-center font-bold">{parishName}</div>}
      <div className="text-center text-sm font-bold"><Bi ta="ஒப்புகைச் சீட்டு" en="Acknowledgement" className="items-center" /></div>
      <dl className="text-sm space-y-1.5">
        <div className="flex justify-between gap-3"><dt className="text-on-surface-variant">எண் / No.</dt><dd className="font-mono font-bold">{requestNo(request._id)}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-on-surface-variant">அடையாளம் / Ref</dt><dd className="font-mono text-xs break-all">{request._id}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-on-surface-variant">வகை / Kind</dt><dd>{KIND_LABEL[request.kind].ta} / {KIND_LABEL[request.kind].en}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-on-surface-variant">தேதி / Date</dt><dd>{formatDate(request.createdAt || todayIST())}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-on-surface-variant">கோரியவர் / Requester</dt><dd>{request.requester_name_ta}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-on-surface-variant">கட்டணம் / Fee</dt><dd>{formatPaise(fee?.amount)} · {fs?.ta} / {fs?.en}</dd></div>
        {fee?.receipt_number && <div className="flex justify-between gap-3"><dt className="text-on-surface-variant">ரசீது / Receipt</dt><dd>{fee.receipt_number}</dd></div>}
      </dl>
      <p className="text-[11px] text-on-surface-variant text-center pt-2">இந்தச் சீட்டை எடுத்து வரவும் / Please bring this slip when you collect.</p>
    </div>
  );
}
