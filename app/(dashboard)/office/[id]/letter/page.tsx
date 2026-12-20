"use client";

import { useParams } from "next/navigation";
import PageShell from "@/components/ui/PageShell";
import Bi from "@/components/liturgy/Bi";
import { FormError } from "@/components/liturgy/shared";
import NoAccess from "@/components/office/NoAccess";
import { CanonicalLetterIssue, LetterIssue } from "@/components/office/LetterIssue";
import { LETTER_TYPE, OfficeStatusPill, requestNo } from "@/components/office/labels";
import { useServiceRequest } from "@/hooks/useOffice";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import { isStaffView } from "@/types/office";

export default function LetterPage() {
  const { id } = useParams<{ id: string }>();
  const { can } = useSession();
  const allowed = can(P.service.manage);
  const { data: res, isLoading } = useServiceRequest(id, allowed);
  const r = res?.data;
  const title = "கடிதம் / Letter";
  if (!allowed) return <NoAccess title={title} />;
  const staff = r && isStaffView(r) ? r : null;
  const lt = staff ? String(staff.details.letter_type ?? "") : "";
  return (
    <PageShell title={`${title}${staff ? ` · ${requestNo(staff._id)}` : ""}`} breadcrumb={[{ href: "/office", label: "கோரிக்கைகள் / Queue" }, { href: `/office/${id}`, label: "கோரிக்கை / Request" }, { label: "கடிதம் / Letter" }]}>
      {isLoading && <p className="text-sm text-on-surface-variant">ஏற்றுகிறது… / Loading…</p>}
      {res && !res.success && <FormError message={res.message} />}
      {r && !staff && <FormError message="இந்தக் கோரிக்கையைக் கையாள அனுமதி இல்லை / You cannot work on this request" />}
      {staff && staff.kind === "certificate" && <FormError message="இது கடிதக் கோரிக்கை அல்ல / This is not a letter request" />}
      {staff && staff.kind !== "certificate" && (
        <section className="bg-surface-container-lowest rounded-xl border p-4 sm:p-5 space-y-3 max-w-3xl" style={{ borderColor: "var(--outline-variant)" }}>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <b>{requestNo(staff._id)}</b><OfficeStatusPill request={staff} />
            {staff.kind === "letter" && <Bi ta={LETTER_TYPE[lt]?.ta ?? lt} en={LETTER_TYPE[lt]?.en} />}
            {staff.kind === "meeting" && <Bi ta="சுதந்திரச் சான்று / தடையின்மைக் கடிதம்" en="Free-status / no-objection letter" />}
          </div>
          {staff.kind === "letter" ? <LetterIssue r={staff} /> : can(P.letter.canonicalIssue) ? <CanonicalLetterIssue r={staff} /> : <p className="text-sm text-on-surface-variant">பங்குத்தந்தை மட்டும் / Parish priest only</p>}
        </section>
      )}
    </PageShell>
  );
}
