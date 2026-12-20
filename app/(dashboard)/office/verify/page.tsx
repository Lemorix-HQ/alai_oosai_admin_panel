"use client";

import { useState } from "react";
import PageShell from "@/components/ui/PageShell";
import Bi from "@/components/liturgy/Bi";
import { BField, FormError } from "@/components/liturgy/shared";
import { TextInput } from "@/components/ui/Field";
import NoAccess from "@/components/office/NoAccess";
import VerifyResultCard from "@/components/office/VerifyResultCard";
import { useVerifyCertificate } from "@/hooks/useOffice";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";

export default function OfficeVerifyPage() {
  const { can } = useSession();
  const verify = useVerifyCertificate();
  const [code, setCode] = useState("");
  const title = "சரிபார்ப்பு / Verify a certificate";
  if (!can(P.service.read)) return <NoAccess title={title} />;
  const res = verify.data;
  return (
    <PageShell title={title} breadcrumb={[{ href: "/office", label: "கோரிக்கைகள் / Queue" }, { label: "சரிபார்ப்பு / Verify" }]}>
      <div className="max-w-md space-y-4">
        <form className="flex flex-col sm:flex-row gap-2 sm:items-end" onSubmit={(e) => { e.preventDefault(); if (code.trim()) verify.mutate(code); }}>
          <BField ta="சரிபார்ப்புக் குறியீடு" en="Verify code"><TextInput value={code} maxLength={16} className="font-mono uppercase" onChange={(e) => setCode(e.target.value)} /></BField>
          <button type="submit" disabled={!code.trim() || verify.isPending} className="px-4 py-2.5 rounded-lg text-sm font-bold disabled:opacity-50" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}><Bi ta="சரிபார்" en="Check" /></button>
        </form>
        {res && !res.success && <FormError message={res.message} />}
        {res?.success && res.data && <VerifyResultCard result={res.data} />}
      </div>
    </PageShell>
  );
}
