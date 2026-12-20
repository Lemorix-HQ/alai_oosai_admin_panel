"use client";

import { useState } from "react";
import { formatDate, formatPaise } from "@/lib/utils";
import { useClearRefund, useIntentionList } from "@/hooks/useLiturgy";
import Bi from "./Bi";
import { FormError } from "./shared";

/** Cancelled bookings the office still owes money for. "Mark refunded" once it has been paid back by hand. */
export default function RefundDueList() {
  const { data } = useIntentionList({ status: "cancelled", limit: 100 });
  const clear = useClearRefund();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const rows = (data?.data?.items ?? []).filter((b) => b.refund_due);
  if (rows.length === 0) return null;

  async function done(id: string) {
    setError(null);
    setBusy(id);
    try {
      const r = await clear.mutateAsync(id);
      if (!r.success) setError(r.message || "செய்ய இயலவில்லை / Could not update");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="bg-surface-container-lowest rounded-xl shadow-sm" style={{ borderColor: "color-mix(in srgb, var(--error) 40%, transparent)" }}>
      <header className="px-4 py-3 border-b" style={{ borderColor: "color-mix(in srgb, var(--error) 40%, transparent)", color: "var(--on-error-container)" }}>
        <h3 className="font-bold"><Bi ta={`பணம் திருப்பித் தர வேண்டியவை (${rows.length})`} en={`Refunds due (${rows.length})`} /></h3>
      </header>
      <div className="px-4 pt-3"><FormError message={error} /></div>
      <ul className="divide-y" style={{ borderColor: "var(--outline-variant)" }}>
        {rows.map((b) => (
          <li key={b.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
            <span className="flex-1 min-w-[12rem]">
              {b.names.map((n) => n.name_ta).join(", ")}
              <span className="block text-xs text-on-surface-variant">
                {b.occurrences[0] ? formatDate(b.occurrences[0].date) : ""}
                {b.requested_by_name_ta ? ` · ${b.requested_by_name_ta}` : ""}
                {b.requested_by_phone ? ` · ${b.requested_by_phone}` : ""}
                {b.cancel_reason ? ` · ${b.cancel_reason}` : ""}
              </span>
            </span>
            <span className="font-semibold">{formatPaise(b.amount)}</span>
            <button type="button" disabled={busy === b.id} onClick={() => done(b.id)} className="px-3 py-1.5 rounded-lg border text-xs font-semibold disabled:opacity-50" style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}>
              <Bi ta="திருப்பிக் கொடுத்தாயிற்று" en="Mark refunded" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
