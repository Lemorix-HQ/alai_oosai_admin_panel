"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import PageShell from "@/components/ui/PageShell";
import Bi from "@/components/liturgy/Bi";
import { FormError } from "@/components/liturgy/shared";
import NoAccess from "@/components/office/NoAccess";
import PaymentPanel from "@/components/office/PaymentPanel";
import RequestFiles from "@/components/office/RequestFiles";
import RequestWorkflow from "@/components/office/RequestWorkflow";
import { CanonicalLetterIssue } from "@/components/office/LetterIssue";
import { CERT_TYPE, KIND_LABEL, LETTER_TYPE, OfficeStatusPill, PURPOSE, STATUS_EN, VIA, requestNo, statusTa } from "@/components/office/labels";
import { useServiceRequest } from "@/hooks/useOffice";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import { formatDate, formatDateTime } from "@/lib/utils";
import { isStaffView, requestIdOf, type OfficeRequest, type TypedSubject } from "@/types/office";

function Card({ ta, en, children }: { ta: string; en: string; children: React.ReactNode }) {
  return (
    <section className="bg-surface-container-lowest rounded-xl border p-4 sm:p-5 space-y-3" style={{ borderColor: "var(--outline-variant)" }}>
      <h2 className="font-bold" style={{ color: "var(--primary)" }}><Bi ta={ta} en={en} /></h2>
      {children}
    </section>
  );
}
function Row({ ta, en, children }: { ta: string; en: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[9rem_1fr] gap-2 text-sm">
      <div className="text-on-surface-variant"><Bi ta={ta} en={en} /></div>
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}

function Details({ r }: { r: OfficeRequest }) {
  const d = r.details as Record<string, unknown> & { subject?: TypedSubject };
  const str = (k: string) => (typeof d[k] === "string" && d[k] ? (d[k] as string) : null);
  const subjectMember = isStaffView(r) ? r.subject_member_id : null;
  const dates = Array.isArray(d.preferred_dates) ? (d.preferred_dates as string[]) : [];
  return (
    <div className="space-y-2">
      {r.kind === "certificate" && (<>
        <Row ta="சான்றிதழ்" en="Certificate"><Bi ta={CERT_TYPE[str("certificate_type") ?? ""]?.ta ?? "—"} en={CERT_TYPE[str("certificate_type") ?? ""]?.en} /></Row>
        <Row ta="நோக்கம்" en="Purpose"><Bi ta={PURPOSE[str("purpose") ?? ""]?.ta ?? "—"} en={PURPOSE[str("purpose") ?? ""]?.en} /></Row>
        {str("purpose_note") && <Row ta="குறிப்பு" en="Note">{str("purpose_note")}</Row>}
        {str("collector_name") && <Row ta="பெறுபவர்" en="Collector">{str("collector_name")}</Row>}
      </>)}
      {r.kind === "letter" && (<>
        <Row ta="கடிதம்" en="Letter"><Bi ta={LETTER_TYPE[str("letter_type") ?? ""]?.ta ?? "—"} en={LETTER_TYPE[str("letter_type") ?? ""]?.en} /></Row>
        {str("purpose_note") && <Row ta="குறிப்பு" en="Note">{str("purpose_note")}</Row>}
      </>)}
      {r.kind === "meeting" && (<>
        <Row ta="தலைப்பு" en="Topic">{str("topic") === "free_status" ? "திருமண சுதந்திரச் சான்று / Free status" : str("topic")}</Row>
        {dates.length > 0 && <Row ta="விருப்பத் தேதிகள்" en="Preferred dates">{dates.map((x) => formatDate(x)).join(", ")}</Row>}
        {str("note") && <Row ta="குறிப்பு" en="Note">{str("note")}</Row>}
      </>)}
      {d.subject && (
        <Row ta="நபர் (பதிவில் இல்லை)" en="Person (typed, not in census)">
          <div className="font-medium">{d.subject.name_ta}{d.subject.name ? ` / ${d.subject.name}` : ""}</div>
          <div className="text-xs text-on-surface-variant">
            {[d.subject.father_name && `தந்தை / Father: ${d.subject.father_name}`, d.subject.mother_name && `தாய் / Mother: ${d.subject.mother_name}`, d.subject.approx_year && `≈ ${d.subject.approx_year}`, d.subject.place].filter(Boolean).join(" · ")}
          </div>
        </Row>
      )}
      {subjectMember && <Row ta="உறுப்பினர்" en="Member"><Link href={`/members/${subjectMember}`} className="underline" style={{ color: "var(--primary)" }}>திறக்க / Open</Link></Row>}
    </div>
  );
}

export default function OfficeRequestPage() {
  const { id } = useParams<{ id: string }>();
  const { can } = useSession();
  const allowed = can(P.service.read);
  const { data: res, isLoading } = useServiceRequest(id, allowed);
  const r = res?.data;
  const title = "அலுவலகக் கோரிக்கை / Office request";
  if (!allowed) return <NoAccess title={title} />;

  const staff = r && isStaffView(r) ? r : null;
  const canManage = Boolean(staff) && can(P.service.manage);
  const rid = r ? requestIdOf(r) : id;

  return (
    <PageShell title={`${title} · ${requestNo(rid)}`} breadcrumb={[{ href: "/office", label: "கோரிக்கைகள் / Queue" }, { label: requestNo(rid) }]}>
      {isLoading && <p className="text-sm text-on-surface-variant">ஏற்றுகிறது… / Loading…</p>}
      {res && !res.success && <FormError message={res.message || "ஏற்ற இயலவில்லை / Could not load"} />}
      {r && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-4">
            <Card ta="கோரிக்கை" en="Request">
              <Row ta="வகை" en="Kind"><Bi ta={KIND_LABEL[r.kind].ta} en={KIND_LABEL[r.kind].en} /></Row>
              <Row ta="நிலை" en="Status"><OfficeStatusPill request={r} /></Row>
              <Row ta="கோரியவர்" en="Requester">{r.requester_name_ta}<div className="text-xs text-on-surface-variant">{r.requester_phone}</div></Row>
              <Row ta="வழி" en="Raised via">{r.raised_via ? <Bi ta={VIA[r.raised_via]?.ta ?? r.raised_via} en={VIA[r.raised_via]?.en} /> : "—"}</Row>
              <Row ta="தேதி" en="Created">{formatDateTime(r.createdAt)}</Row>
              {staff?.family_id && <Row ta="குடும்பம்" en="Family"><Link href={`/families/${staff.family_id}`} className="underline" style={{ color: "var(--primary)" }}>திறக்க / Open</Link></Row>}
              {r.public_note_ta && <Row ta="குடும்பக் குறிப்பு" en="Note to family">{r.public_note_ta}</Row>}
              <Details r={r} />
              {staff && r.status !== "cancelled" && r.status !== "rejected" && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {r.kind === "certificate" && <Link href={`/office/${rid}/certificate`} className="px-4 py-2 rounded-lg border text-sm font-semibold" style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}><Bi ta="சான்றிதழ் பக்கம்" en="Certificate page" /></Link>}
                  {r.kind === "letter" && <Link href={`/office/${rid}/letter`} className="px-4 py-2 rounded-lg border text-sm font-semibold" style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}><Bi ta="கடிதப் பக்கம்" en="Letter page" /></Link>}
                </div>
              )}
            </Card>
            <Card ta="கட்டணம்" en="Fee and payment"><PaymentPanel request={r} canManage={canManage} /></Card>
            <Card ta="கோப்புகள்" en="Files"><RequestFiles requestId={rid} files={r.files ?? []} canManage={canManage} /></Card>
          </div>
          <div className="space-y-4">
            {staff && canManage ? (
              <Card ta="செயல்கள்" en="Actions"><RequestWorkflow request={staff} /></Card>
            ) : (
              <Card ta="செயல்கள்" en="Actions"><p className="text-sm text-on-surface-variant">பார்வை மட்டும் / Read only</p></Card>
            )}
            {staff && canManage && r.kind === "meeting" && can(P.letter.canonicalIssue) && (
              <Card ta="சுதந்திரச் சான்று / தடையின்மைக் கடிதம்" en="Free-status / no-objection letter"><CanonicalLetterIssue r={staff} /></Card>
            )}
            <Card ta="நிகழ்வுகள்" en="Timeline">
              <ol className="space-y-2 text-sm">
                {r.timeline.map((t, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="text-on-surface-variant whitespace-nowrap">{formatDateTime(t.at)}</span>
                    <span><b>{statusTa(t)}</b> <span className="text-on-surface-variant">· {STATUS_EN[t.status]}</span>
                      {"note" in t && t.note ? <div className="text-xs text-on-surface-variant">{t.note}</div> : null}</span>
                  </li>
                ))}
              </ol>
            </Card>
          </div>
        </div>
      )}
    </PageShell>
  );
}
