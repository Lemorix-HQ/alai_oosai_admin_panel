"use client";

import { useState } from "react";
import Link from "next/link";
import PageShell from "@/components/ui/PageShell";
import EmptyState from "@/components/ui/EmptyState";
import Bi from "@/components/liturgy/Bi";
import { BField, FormError } from "@/components/liturgy/shared";
import { Select } from "@/components/ui/Field";
import NoAccess from "@/components/office/NoAccess";
import { CERT_TYPE, FEE_STATUS, KIND_LABEL, LETTER_TYPE, OfficeStatusPill, STATUSES, STATUS_EN, requestNo, statusTa } from "@/components/office/labels";
import { useServiceRequests } from "@/hooks/useOffice";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import { formatDate, formatPaise } from "@/lib/utils";
import { requestIdOf, isStaffView, type OfficeRequest, type ServiceKind } from "@/types/office";

/** One line saying who or what a request is about, without opening it: a typed name, else the document asked for. */
function subjectOf(r: OfficeRequest): React.ReactNode {
  const d = r.details as Record<string, unknown> & { subject?: { name_ta?: string }; certificate_type?: string; letter_type?: string; topic?: string };
  if (d.subject?.name_ta) return d.subject.name_ta;
  const label = d.certificate_type ? CERT_TYPE[d.certificate_type]
    : d.letter_type ? LETTER_TYPE[d.letter_type]
    : d.topic === "free_status" ? { ta: "திருமண சுதந்திரச் சான்று", en: "Free status" } : null;
  if (label) return <Bi ta={label.ta} en={label.en} />;
  return d.certificate_type || d.letter_type || d.topic || "";
}

export default function OfficeQueuePage() {
  const { can } = useSession();
  const allowed = can(P.service.read);
  const [kind, setKind] = useState("");
  const [status, setStatus] = useState("");
  const [refundDue, setRefundDue] = useState(false);
  const [page, setPage] = useState(1);

  const { data: res, isLoading } = useServiceRequests(
    { kind: (kind || undefined) as ServiceKind | undefined, status: status || undefined, refund_due: refundDue || undefined, page },
    allowed,
  );
  const list = res?.data;
  const pages = list ? Math.max(1, Math.ceil(list.total / (list.page_size || 1))) : 1;
  const title = "அலுவலக கோரிக்கைகள் / Office requests";
  if (!allowed) return <NoAccess title={title} />;

  const change = (fn: () => void) => { fn(); setPage(1); };

  return (
    <PageShell
      title={title}
      subtitle="சான்றிதழ், கடிதம், சந்திப்பு / Certificates, letters and meetings"
      action={can(P.service.manage) ? { href: "/office/counter", label: "கவுண்டர் / Counter", icon: "point_of_sale" } : undefined}
    >
      <div className="bg-surface-container-lowest rounded-xl border p-4 mb-4 grid gap-3 sm:grid-cols-4 items-end" style={{ borderColor: "var(--outline-variant)" }}>
        <BField ta="வகை" en="Kind">
          <Select value={kind} onChange={(e) => change(() => setKind(e.target.value))}>
            <option value="">அனைத்தும் / All</option>
            {(Object.keys(KIND_LABEL) as ServiceKind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k].ta} / {KIND_LABEL[k].en}</option>)}
          </Select>
        </BField>
        <BField ta="நிலை" en="Status">
          <Select value={status} onChange={(e) => change(() => setStatus(e.target.value))}>
            <option value="">அனைத்தும் / All</option>
            {STATUSES.map((s) => <option key={s} value={s}>{statusTa({ status: s })} / {STATUS_EN[s]}</option>)}
          </Select>
        </BField>
        <label className="flex items-center gap-2 text-sm pb-2">
          <input type="checkbox" checked={refundDue} onChange={(e) => change(() => setRefundDue(e.target.checked))} />
          <Bi ta="பணம் திருப்ப வேண்டியவை" en="Refund due" />
        </label>
      </div>

      {res && !res.success && <FormError message={res.message || "ஏற்ற இயலவில்லை / Could not load"} />}
      {isLoading && <p className="text-sm text-on-surface-variant">ஏற்றுகிறது… / Loading…</p>}

      <div className="bg-surface-container-lowest rounded-xl border overflow-x-auto" style={{ borderColor: "var(--outline-variant)" }}>
        {list && list.items.length === 0 ? (
          <EmptyState icon="inbox" title="கோரிக்கைகள் இல்லை / No requests" />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-on-surface-variant border-b" style={{ borderColor: "var(--outline-variant)" }}>
                {[["எண்", "No."], ["தேதி", "Date"], ["வகை", "Kind"], ["கோரியவர்", "Requester"], ["பொருள்", "Subject"], ["நிலை", "Status"], ["கட்டணம்", "Fee"]].map(([ta, en]) => (
                  <th key={en} className="px-3 py-2 font-bold"><Bi ta={ta} en={en} /></th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list?.items.map((r) => {
                const id = requestIdOf(r);
                const refund = isStaffView(r) && r.refund_due;
                return (
                  <tr key={id} className="border-b last:border-0 hover:bg-surface-container-low" style={{ borderColor: "var(--outline-variant)" }}>
                    <td className="px-3 py-2 font-mono text-xs"><Link href={`/office/${id}`} className="underline" style={{ color: "var(--primary)" }}>{requestNo(id)}</Link></td>
                    <td className="px-3 py-2 whitespace-nowrap">{formatDate(r.createdAt)}</td>
                    <td className="px-3 py-2"><Bi ta={KIND_LABEL[r.kind].ta} en={KIND_LABEL[r.kind].en} /></td>
                    <td className="px-3 py-2">{r.requester_name_ta}<div className="text-[11px] text-on-surface-variant">{r.requester_phone}</div></td>
                    <td className="px-3 py-2">{subjectOf(r)}</td>
                    <td className="px-3 py-2" title={statusTa(r)}><OfficeStatusPill request={r} />{refund && <div className="text-[11px] font-bold mt-1" style={{ color: "var(--on-error-container)" }}>பணம் திருப்ப வேண்டும் / Refund due</div>}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{r.fee ? <>{formatPaise(r.fee.amount)}<div className="text-[11px] text-on-surface-variant"><Bi ta={FEE_STATUS[r.fee.status]?.ta ?? r.fee.status} en={FEE_STATUS[r.fee.status]?.en} /></div></> : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-xs text-on-surface-variant">
          <span>{list?.total} · {page} / {pages}</span>
          <div className="flex gap-2">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1.5 rounded-lg border bg-surface-container-lowest disabled:opacity-40" style={{ borderColor: "var(--outline-variant)" }}>Previous</button>
            <button disabled={page >= pages} onClick={() => setPage(page + 1)} className="px-3 py-1.5 rounded-lg border bg-surface-container-lowest disabled:opacity-40" style={{ borderColor: "var(--outline-variant)" }}>Next</button>
          </div>
        </div>
      )}
    </PageShell>
  );
}
