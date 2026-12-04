"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import PageShell from "@/components/ui/PageShell";
import Bi from "@/components/liturgy/Bi";
import { FormError } from "@/components/liturgy/shared";
import NoAccess from "@/components/office/NoAccess";
import RegisterSearch from "@/components/office/RegisterSearch";
import { RevokeControl, issueAmber, issueBtn, useWaiver } from "@/components/office/IssueControls";
import { CERT_TYPE, OfficeStatusPill, PURPOSE, REGISTER_OF, requestNo } from "@/components/office/labels";
import { useCertificatePrint, useIssueCertificate, useRegisterEntry, useLinkRegisterEntry, useServiceRequest, useUpdateServiceRequest } from "@/hooks/useOffice";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import { formatDate, formatIfDate } from "@/lib/utils";
import { isStaffView, requestIdOf, type RequestStaffView } from "@/types/office";

const SELF_APPROVE = "நீங்கள் எழுப்பிய கோரிக்கையை நீங்களே அங்கீகரிக்க முடியாது / You can't approve a request you raised";

function Card({ ta, en, children }: { ta: string; en: string; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-xl border p-4 sm:p-5 space-y-3" style={{ borderColor: "#e2e8f0" }}>
      <h2 className="font-bold" style={{ color: "#0D5C63" }}><Bi ta={ta} en={en} /></h2>
      {children}
    </section>
  );
}

/** Where an entry came from when it is not the parish's own book. */
const AUTHORITY: Record<string, { ta: string; en: string }> = {
  parish_register: { ta: "பங்குப் பதிவேடு", en: "Parish register" },
  passbook_transcription: { ta: "கையேட்டிலிருந்து படியெடுத்தது", en: "Copied from a passbook" },
  external_certificate: { ta: "வெளிச் சான்றிதழ்", en: "External certificate" },
  declared: { ta: "வாய்மொழி அறிவிப்பு", en: "Declared" },
};

/** The linked entry as the register holds it, so the office can see it is the right person before approving. */
function LinkedEntry({ entryId }: { entryId: string }) {
  const { can } = useSession();
  const readable = can(P.register.read);
  const q = useRegisterEntry(entryId, readable);
  if (!readable) return <p className="text-xs text-slate-500">பதிவைப் பார்க்க அனுமதி இல்லை / You may not read the register</p>;
  if (q.isLoading) return <p className="text-xs text-slate-500">ஏற்றுகிறது… / Loading…</p>;
  if (q.data && !q.data.success) return <FormError message={q.data.message} />;
  const e = q.data?.data?.entry;
  if (!e) return null;
  const name = e.register_type === "marriage"
    ? [e.groom_name, e.bride_name].filter(Boolean).join(" / ")
    : [e.person_name_ta, e.person_name].filter(Boolean).join(" / ");
  const rows: [string, string, React.ReactNode][] = [
    ["பெயர்", "Name", name || "—"],
    ...(e.register_type !== "marriage" ? [["பெற்றோர்", "Parents", [e.father_name && `தந்தை / Father: ${e.father_name}`, e.mother_name && `தாய் / Mother: ${e.mother_name}`].filter(Boolean).join(" · ") || "—"] as [string, string, React.ReactNode]] : []),
    ["தேதி", "Date", formatIfDate(e.event_date)],
    ["இடம்", "Place", e.place || "—"],
    ["தொகுதி-பக்கம்-எண்", "Vol-Page-No", [e.register_volume, e.register_page, e.entry_number].map((x) => x ?? "—").join(" · ")],
  ];
  const corrections = q.data?.data?.corrections ?? [];
  return (
    <dl className="grid grid-cols-[8rem_1fr] gap-x-3 gap-y-1 text-sm rounded-lg p-3" style={{ backgroundColor: "#f7f9fc" }}>
      {rows.map(([ta, en, v]) => (
        <div key={en} className="contents"><dt className="text-slate-500"><Bi ta={ta} en={en} /></dt><dd className="break-words">{v}</dd></div>
      ))}
      {e.authority && e.authority !== "parish_register" && (
        <div className="contents"><dt className="text-slate-500"><Bi ta="ஆதாரம்" en="Source" /></dt><dd className="text-amber-700">{AUTHORITY[e.authority] ? `${AUTHORITY[e.authority].ta} / ${AUTHORITY[e.authority].en}` : String(e.authority)}</dd></div>
      )}
      {corrections.length > 0 && <div className="col-span-2 text-[11px] text-slate-500">திருத்தங்கள் / Corrections: {corrections.length} (மேலே சேர்க்கப்பட்டுள்ளன / already applied above)</div>}
    </dl>
  );
}

/** The part of the page that needs the loaded request, so the hooks below run only once it is there. */
function CertificateWork({ r }: { r: RequestStaffView }) {
  const { can, user } = useSession();
  const link = useLinkRegisterEntry();
  const update = useUpdateServiceRequest();
  const issue = useIssueCertificate();
  const waiver = useWaiver(r);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [relinking, setRelinking] = useState(false);

  const d = r.details;
  const certType = d.certificate_type ?? "baptism";
  const entryId = d.register_entry_id;
  const issuedId = d.certificate_issue_id as string | undefined;
  const issuedNo = (d as Record<string, unknown>).certificate_number as string | undefined;
  const canLinkNow = ["submitted", "in_review"].includes(r.status) && !issuedId;
  const selfRaised = Boolean(user?.id && r.raised_by_user_id && String(r.raised_by_user_id) === user.id);
  const canApprove = can(P.service.approve);
  const approveWhy = selfRaised ? SELF_APPROVE : !canApprove ? "அங்கீகரிக்க அனுமதி இல்லை / You may not approve requests" : null;
  const printQ = useCertificatePrint(r._id, Boolean(issuedId));
  const printed = printQ.data?.data;

  async function doLink(entry_id: string) {
    setLinkError(null);
    const res = await link.mutateAsync({ id: r._id, entry_id });
    if (!res.success) return setLinkError(res.message);
    setRelinking(false);
  }
  async function move(status: string) {
    setError(null);
    const res = await update.mutateAsync({ id: r._id, payload: { status } });
    if (!res.success) setError(res.message);
  }
  async function doIssue() {
    setError(null);
    const res = await issue.mutateAsync({ id: r._id, waiver: waiver.payload });
    if (!res.success) setError(res.message);
  }

  const typed = d.subject;
  const memberId = r.subject_member_id ?? undefined;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-4">
        <Card ta="கோரிக்கை" en="Request">
          <div className="text-sm space-y-1">
            <div className="flex flex-wrap items-center gap-3">
              <b>{requestNo(r._id)}</b><OfficeStatusPill request={r} />
            </div>
            <p><Bi ta={CERT_TYPE[certType]?.ta ?? certType} en={CERT_TYPE[certType]?.en} /></p>
            <p className="text-slate-600">நோக்கம் / Purpose: {PURPOSE[d.purpose ?? ""]?.ta ?? "—"} / {PURPOSE[d.purpose ?? ""]?.en ?? "—"}</p>
            <p className="text-slate-600">கோரியவர் / Requester: {r.requester_name_ta} · {r.requester_phone}</p>
            {typed && (
              <p className="text-slate-600">
                நபர் / Person: <b>{typed.name_ta}{typed.name ? ` / ${typed.name}` : ""}</b>
                {[typed.father_name && `தந்தை ${typed.father_name}`, typed.mother_name && `தாய் ${typed.mother_name}`, typed.approx_year && `≈ ${typed.approx_year}`].filter(Boolean).length > 0 &&
                  ` — ${[typed.father_name && `தந்தை / Father ${typed.father_name}`, typed.mother_name && `தாய் / Mother ${typed.mother_name}`, typed.approx_year && `≈ ${typed.approx_year}`].filter(Boolean).join(" · ")}`}
              </p>
            )}
            {memberId && <p><Link href={`/members/${memberId}`} className="underline" style={{ color: "#0D5C63" }}>உறுப்பினர் / Member</Link></p>}
          </div>
        </Card>

        <Card ta="பதிவேட்டுப் பதிவு" en="Register entry">
          {entryId && !relinking ? (
            <div className="space-y-2 text-sm">
              <p style={{ color: "#166534" }}><Bi ta="பதிவு இணைக்கப்பட்டது" en="An entry is linked" /> <span className="text-slate-500">· …{String(entryId).slice(-6)}</span></p>
              <LinkedEntry entryId={String(entryId)} />
              {canLinkNow && <button type="button" className="text-sm underline" style={{ color: "#0D5C63" }} onClick={() => setRelinking(true)}><Bi ta="வேறு பதிவை இணை" en="Link a different entry" /></button>}
            </div>
          ) : canLinkNow ? (
            <RegisterSearch
              fixedType={REGISTER_OF[certType]}
              defaults={{ name: typed?.name_ta ?? typed?.name, father: typed?.father_name, mother: typed?.mother_name, year: typed?.approx_year ? String(typed.approx_year) : undefined, member_id: memberId }}
              onLink={doLink}
              canCreate={can(P.register.create)}
              linkBusy={link.isPending}
              linkError={linkError}
            />
          ) : (
            <p className="text-sm text-slate-500">இந்த நிலையில் பதிவை மாற்ற முடியாது / The entry cannot be changed at this stage</p>
          )}
        </Card>
      </div>

      <div className="space-y-4">
        {!issuedId && (
          <>
            <Card ta="அங்கீகாரம்" en="Approve">
              {r.status === "approved" ? (
                <p className="text-sm" style={{ color: "#166534" }}><Bi ta="அங்கீகரிக்கப்பட்டது" en="Approved" /></p>
              ) : (
                <div className="space-y-2">
                  {r.status === "submitted" && (
                    <button type="button" disabled={update.isPending} className={issueBtn} style={issueAmber} onClick={() => move("in_review")}><Bi ta="பரிசீலனைக்கு எடு" en="Start review" /></button>
                  )}
                  {r.status === "in_review" && (
                    <>
                      <button type="button" disabled={update.isPending || Boolean(approveWhy)} title={approveWhy ?? undefined} aria-label={approveWhy ? `Approve — ${approveWhy}` : undefined}
                        className={issueBtn} style={issueAmber} onClick={() => move("approved")}>
                        <Bi ta="அங்கீகரி" en="Approve" />
                      </button>
                      {approveWhy && <p className="text-xs" style={{ color: "#991b1b" }}>{approveWhy}</p>}
                      {!entryId && <p className="text-xs text-slate-500">முதலில் பதிவை இணைக்கவும் / Link the register entry first</p>}
                    </>
                  )}
                  {!["submitted", "in_review"].includes(r.status) && <p className="text-sm text-slate-500">இந்த நிலையில் அங்கீகரிக்க முடியாது / Cannot be approved from this status</p>}
                </div>
              )}
            </Card>
            <Card ta="வழங்கு" en="Issue">
              {r.status !== "approved" || !entryId ? (
                <p className="text-sm text-slate-500">பதிவை இணைத்து அங்கீகரித்த பின் வழங்கலாம் / Link an entry and approve first</p>
              ) : (
                <div className="space-y-3">
                  {waiver.field}
                  <button type="button" disabled={issue.isPending || !waiver.ready || !canApprove} className={issueBtn} style={issueAmber} onClick={doIssue}>
                    <Bi ta="சான்றிதழ் வழங்கு" en="Issue certificate" />
                  </button>
                  {!canApprove && <p className="text-xs" style={{ color: "#991b1b" }}>வழங்க அனுமதி இல்லை / You may not issue</p>}
                </div>
              )}
            </Card>
          </>
        )}

        {issuedId && (
          <Card ta="வழங்கப்பட்ட சான்றிதழ்" en="Issued certificate">
            <div className="text-sm space-y-2">
              <p>எண் / Number: <b>{issuedNo ?? printed?.certificate.number}</b></p>
              {printed && <p>சரிபார்ப்புக் குறியீடு / Verify code: <b className="font-mono tracking-widest">{printed.certificate.verify_code}</b> · {formatDate(printed.certificate.issued_on)}</p>}
              {printed?.certificate.revoked && <p style={{ color: "#991b1b" }}>ரத்து செய்யப்பட்டது / Revoked: {printed.certificate.revoked_reason}</p>}
              <Link href={`/office/${r._id}/certificate/print`} className={`inline-block ${issueBtn}`} style={issueAmber}><Bi ta="அச்சுக்குச் செல்" en="Print" /></Link>
            </div>
            {!printed?.certificate.revoked && (
              <div className="border-t pt-3" style={{ borderColor: "#e2e8f0" }}>
                <RevokeControl certificateId={issuedId} onlyPriest={false} allowed={canApprove} />
              </div>
            )}
          </Card>
        )}
        <FormError message={error} />
      </div>
    </div>
  );
}

export default function CertificatePage() {
  const { id } = useParams<{ id: string }>();
  const { can } = useSession();
  const allowed = can(P.service.manage);
  const { data: res, isLoading } = useServiceRequest(id, allowed);
  const r = res?.data;
  const title = "சான்றிதழ் / Certificate";
  if (!allowed) return <NoAccess title={title} />;
  const staff = r && isStaffView(r) ? r : null;
  return (
    <PageShell title={`${title}${r ? ` · ${requestNo(requestIdOf(r))}` : ""}`} breadcrumb={[{ href: "/office", label: "கோரிக்கைகள் / Queue" }, { href: `/office/${id}`, label: "கோரிக்கை / Request" }, { label: "சான்றிதழ் / Certificate" }]}>
      {isLoading && <p className="text-sm text-slate-500">ஏற்றுகிறது… / Loading…</p>}
      {res && !res.success && <FormError message={res.message} />}
      {r && r.kind !== "certificate" && <FormError message="இது சான்றிதழ் கோரிக்கை அல்ல / This is not a certificate request" />}
      {staff && staff.kind === "certificate" && <CertificateWork r={staff} />}
    </PageShell>
  );
}
