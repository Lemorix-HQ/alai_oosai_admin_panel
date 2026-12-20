"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import PageShell from "@/components/ui/PageShell";
import Bi from "@/components/liturgy/Bi";
import { FormError } from "@/components/liturgy/shared";
import NoAccess from "@/components/office/NoAccess";
import LetterWarnings from "@/components/office/LetterWarnings";
import { DOC_PRINT_CSS, DocFooter, Letterhead } from "@/components/office/PrintDoc";
import { useLetterPrint, useServiceRequest } from "@/hooks/useOffice";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";

/** Splits a stored body into paragraphs; each is rendered as text. */
const paras = (s: string | null | undefined) => (s ?? "").split(/\n{1,}/).map((x) => x.trim()).filter(Boolean);

export default function LetterPrintPage() {
  const { id } = useParams<{ id: string }>();
  const { can } = useSession();
  const allowed = can(P.service.manage);
  const { data: res, isLoading } = useLetterPrint(id, allowed);
  const { data: reqRes } = useServiceRequest(id, allowed);
  const reqStatus = reqRes?.data?.status;
  const closed = reqStatus === "cancelled" || reqStatus === "rejected";
  const title = "கடிதம் அச்சு / Letter print";
  if (!allowed) return <NoAccess title={title} />;
  const c = res?.data;
  const l = c?.letter;
  const failed = res && !res.success;

  return (
    <PageShell
      title={title}
      breadcrumb={[{ href: "/office", label: "கோரிக்கைகள் / Queue" }, { href: `/office/${id}/letter`, label: "கடிதம் / Letter" }, { label: "அச்சு / Print" }]}
      action={l && !l.revoked && !closed ? (
        <button type="button" aria-label="அச்சிடு / Print" onClick={() => window.print()} className="no-print px-5 py-2.5 rounded-lg text-sm font-bold" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
          <Bi ta="அச்சிடு" en="Print" />
        </button>
      ) : undefined}
    >
      <style>{DOC_PRINT_CSS}</style>
      {isLoading && <p className="text-sm text-on-surface-variant">…</p>}
      {failed && <FormError message={res.message || "ஏற்ற முடியவில்லை / Could not load"} />}
      {l && l.revoked && (
        <div className="no-print rounded-lg p-3 mb-4 text-sm" style={{ backgroundColor: "var(--error-container)", color: "var(--on-error-container)" }}>
          <b><Bi ta="இந்தக் கடிதம் ரத்து செய்யப்பட்டது; அச்சிட வேண்டாம்" en="This letter is revoked; do not print it" /></b>
          {l.revoked_reason && <p>{l.revoked_reason}</p>}
          <Link href={`/office/${id}/letter`} className="underline">பக்கத்துக்குத் திரும்பு / Back</Link>
        </div>
      )}
      {l && closed && !l.revoked && (
        <div className="no-print rounded-lg p-3 mb-4 text-sm" style={{ backgroundColor: "var(--error-container)", color: "var(--on-error-container)" }}>
          <b><Bi ta={reqStatus === "cancelled" ? "இந்தக் கோரிக்கை ரத்து செய்யப்பட்டது; அச்சிட வேண்டாம்" : "இந்தக் கோரிக்கை நிராகரிக்கப்பட்டது; அச்சிட வேண்டாம்"} en={reqStatus === "cancelled" ? "This request was cancelled; do not print it" : "This request was rejected; do not print it"} /></b>
          <Link href={`/office/${id}/letter`} className="underline">பக்கத்துக்குத் திரும்பு / Back</Link>
        </div>
      )}
      {l && !l.revoked && <div className="no-print mb-4 max-w-3xl mx-auto"><LetterWarnings letter={l} /></div>}
      {c && l && !l.revoked && (
        <article className="force-light sheet bg-surface-container-lowest rounded-xl border p-8 max-w-3xl mx-auto" style={{ borderColor: "var(--outline-variant)" }}>
          <Letterhead parish={c.parish} />
          <p className="text-sm text-right mb-4">எண் / No.: <b>{l.number}</b></p>
          <div className="text-center mb-6">
            <h2 className="text-xl font-bold">{l.title_ta}</h2>
            <p className="text-sm text-on-surface-variant">{l.title_en}</p>
          </div>
          <div className="space-y-3 text-base leading-relaxed">
            {paras(l.body_ta).map((p, i) => <p key={i}>{p}</p>)}
            {l.extra_ta && paras(l.extra_ta).map((p, i) => <p key={`x${i}`}>{p}</p>)}
            {l.notice_ta && <p className="text-sm">{l.notice_ta}</p>}
          </div>
          <div className="mt-5 space-y-2 text-sm text-on-surface leading-relaxed">
            {paras(l.body_en).map((p, i) => <p key={i}>{p}</p>)}
            {l.notice_en && <p className="text-xs">{l.notice_en}</p>}
          </div>
          <DocFooter issuedOn={l.issued_on} verifyCode={l.verify_code} verifyPath={l.verify_path} verifyUrl={l.verify_url} />
        </article>
      )}
    </PageShell>
  );
}
