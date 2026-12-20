"use client";

import { useState } from "react";
import Link from "next/link";
import Bi from "@/components/liturgy/Bi";
import { BField, FormError, NOT_TAMIL, TAMIL_RE } from "@/components/liturgy/shared";
import { Select, TamilTextArea, TamilTextInput, TextInput } from "@/components/ui/Field";
import { RevokeControl, issueAmber, issueBtn, useWaiver } from "@/components/office/IssueControls";
import LetterWarnings from "@/components/office/LetterWarnings";
import { useFamily } from "@/hooks/useFamilies";
import { useIssueCanonicalLetter, useIssueLetter, useLetterPrint } from "@/hooks/useOffice";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import { formatDate } from "@/lib/utils";
import type { CanonicalLetterKind, RequestStaffView } from "@/types/office";

const CANONICAL: Record<CanonicalLetterKind, { ta: string; en: string }> = {
  free_status: { ta: "திருமண சுதந்திரச் சான்று", en: "Free-status letter" },
  no_objection: { ta: "தடையின்மைக் கடிதம்", en: "No-objection letter" },
};

/** The issued letter: number, code, warnings the priest must read, print link and revoke. */
function IssuedLetter({ r, canonical }: { r: RequestStaffView; canonical: boolean }) {
  const { can } = useSession();
  const q = useLetterPrint(r._id, true);
  const l = q.data?.data?.letter;
  const certId = r.details.certificate_issue_id as string;
  const number = (r.details as Record<string, unknown>).certificate_number as string | undefined;
  // Revoking a canonical letter needs both: the priest's letter permission and the approver's.
  const canRevoke = canonical ? can(P.letter.canonicalIssue) && can(P.service.approve) : can(P.service.approve);
  return (
    <div className="space-y-3 text-sm">
      <p>எண் / Number: <b>{number ?? l?.number}</b></p>
      {q.data && !q.data.success && <FormError message={q.data.message} />}
      {l && (
        <>
          <p>சரிபார்ப்புக் குறியீடு / Verify code: <b className="font-mono tracking-widest">{l.verify_code}</b> · {formatDate(l.issued_on)}</p>
          {l.revoked ? <p style={{ color: "var(--on-error-container)" }}>ரத்து செய்யப்பட்டது / Revoked: {l.revoked_reason}</p> : <LetterWarnings letter={l} />}
        </>
      )}
      <Link href={`/office/${r._id}/letter/print`} className={`inline-block ${issueBtn}`} style={issueAmber}><Bi ta="அச்சுக்குச் செல்" en="Print" /></Link>
      {!l?.revoked && (
        <div className="border-t pt-3" style={{ borderColor: "var(--outline-variant)" }}>
          <RevokeControl certificateId={certId} onlyPriest={canonical} allowed={canRevoke} />
        </div>
      )}
    </div>
  );
}

/** Issue an ordinary letter request: optional Tamil paragraph, fee waiver when due. */
export function LetterIssue({ r }: { r: RequestStaffView }) {
  const { can } = useSession();
  const issue = useIssueLetter();
  const waiver = useWaiver(r);
  const [extra, setExtra] = useState("");
  const [error, setError] = useState<string | null>(null);
  const issued = Boolean(r.details.certificate_issue_id);
  if (issued) return <IssuedLetter r={r} canonical={false} />;
  if (r.status !== "approved") return <p className="text-sm text-on-surface-variant">கோரிக்கையை அங்கீகரித்த பின் வழங்கலாம் / Approve the request first, then issue</p>;
  const extraBad = extra.trim() !== "" && !TAMIL_RE.test(extra);
  return (
    <div className="space-y-3">
      <BField ta="கூடுதல் பத்தி (தமிழ், விருப்பம்)" en="Added paragraph (Tamil, optional)" lang="tamil" error={extraBad ? NOT_TAMIL : null}>
        <TamilTextArea rows={3} maxLength={1000} value={extra} onChange={(e) => setExtra(e.target.value)} />
      </BField>
      {waiver.field}
      <button type="button" className={issueBtn} style={issueAmber} disabled={issue.isPending || extraBad || !waiver.ready || !can(P.service.approve)}
        onClick={async () => {
          setError(null);
          const res = await issue.mutateAsync({ id: r._id, payload: { ...waiver.payload, extra_ta: extra.trim() || undefined } });
          if (!res.success) setError(res.message);
        }}>
        <Bi ta="கடிதம் வழங்கு" en="Issue letter" />
      </button>
      {!can(P.service.approve) && <p className="text-xs" style={{ color: "var(--on-error-container)" }}>வழங்க அனுமதி இல்லை / You may not issue</p>}
      <FormError message={error} />
    </div>
  );
}

/** A free-status or no-objection letter after the meeting with the priest. Gated on `letter.canonical.issue`. */
export function CanonicalLetterIssue({ r }: { r: RequestStaffView }) {
  const { can } = useSession();
  const allowed = can(P.letter.canonicalIssue);
  const familyQ = useFamily(r.family_id ?? "");
  const issue = useIssueCanonicalLetter();
  const waiver = useWaiver(r);
  const [kind, setKind] = useState<CanonicalLetterKind>("free_status");
  const [memberId, setMemberId] = useState("");
  const [parishTa, setParishTa] = useState("");
  const [parishEn, setParishEn] = useState("");
  const [extra, setExtra] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (r.details.certificate_issue_id) return <IssuedLetter r={r} canonical />;
  if (!allowed) return <p className="text-sm text-on-surface-variant">இந்தக் கடிதத்தைப் பங்குத்தந்தை மட்டுமே வழங்க முடியும் / Only the parish priest can issue this letter</p>;
  if (r.status !== "completed") return <p className="text-sm text-on-surface-variant">சந்திப்பு நிறைவான பின் வழங்கலாம் / Complete the meeting first, then issue the letter</p>;

  const members = familyQ.data?.data?.members ?? [];
  const extraBad = extra.trim() !== "" && !TAMIL_RE.test(extra);
  const parishBad = parishTa.trim() === "" || !TAMIL_RE.test(parishTa);
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <BField ta="கடித வகை" en="Letter" required>
          <Select value={kind} onChange={(e) => setKind(e.target.value as CanonicalLetterKind)}>
            {(Object.keys(CANONICAL) as CanonicalLetterKind[]).map((k) => <option key={k} value={k}>{CANONICAL[k].ta} / {CANONICAL[k].en}</option>)}
          </Select>
        </BField>
        <BField ta="குடும்ப உறுப்பினர்" en="Member of the family" required>
          <Select value={memberId} onChange={(e) => setMemberId(e.target.value)}>
            <option value="">— {familyQ.isLoading ? "…" : "தேர்வு / choose"} —</option>
            {members.map((m) => <option key={m._id} value={m._id}>{m.name_ta || m.name}{m.name_ta && m.name ? ` / ${m.name}` : ""}</option>)}
          </Select>
        </BField>
        <BField ta="மற்ற பங்கு (தமிழ்)" en="Other parish (Tamil)" required lang="tamil" error={parishTa && parishBad ? NOT_TAMIL : null}>
          <TamilTextInput value={parishTa} onChange={(e) => setParishTa(e.target.value)} />
        </BField>
        <BField ta="மற்ற பங்கு (ஆங்கிலம்)" en="Other parish (English)" lang="english">
          <TextInput value={parishEn} onChange={(e) => setParishEn(e.target.value)} />
        </BField>
      </div>
      <BField ta="கூடுதல் பத்தி (தமிழ், விருப்பம்)" en="Added paragraph (Tamil, optional)" lang="tamil" error={extraBad ? NOT_TAMIL : null}>
        <TamilTextArea rows={3} maxLength={1000} value={extra} onChange={(e) => setExtra(e.target.value)} />
      </BField>
      {waiver.field}
      <FormError message={error} />
      <button type="button" className={issueBtn} style={issueAmber} disabled={issue.isPending || !memberId || parishBad || extraBad || !waiver.ready}
        onClick={async () => {
          setError(null);
          const res = await issue.mutateAsync({
            id: r._id,
            payload: { ...waiver.payload, kind, member_id: memberId, other_parish_ta: parishTa.trim(), other_parish_en: parishEn.trim() || undefined, extra_ta: extra.trim() || undefined },
          });
          if (!res.success) setError(res.message);
        }}>
        <Bi ta="கடிதம் வழங்கு" en="Issue letter" />
      </button>
    </div>
  );
}
