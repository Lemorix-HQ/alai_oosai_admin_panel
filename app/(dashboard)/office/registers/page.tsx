"use client";

import PageShell from "@/components/ui/PageShell";
import NoAccess from "@/components/office/NoAccess";
import RegisterSearch from "@/components/office/RegisterSearch";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";

export default function RegistersPage() {
  const { can } = useSession();
  const title = "பதிவேடுகள் / Registers";
  if (!can(P.register.read)) return <NoAccess title={title} />;
  return (
    <PageShell title={title} subtitle="பங்கின் திருவருட்சாதனப் பதிவேடுகளைத் தேடுக / Search the parish sacramental registers">
      <div className="bg-surface-container-lowest rounded-xl border p-4 sm:p-5 max-w-5xl" style={{ borderColor: "var(--outline-variant)" }}>
        <RegisterSearch canCreate={can(P.register.create)} />
      </div>
    </PageShell>
  );
}
