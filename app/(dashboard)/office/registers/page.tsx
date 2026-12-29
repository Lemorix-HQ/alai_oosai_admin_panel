"use client";

import { Suspense } from "react";
import PageShell from "@/components/ui/PageShell";
import NoAccess from "@/components/office/NoAccess";
import RegisterSearch from "@/components/office/RegisterSearch";
import RegistersOverview from "@/components/registers/RegistersOverview";
import { useOverviewUrl, type OverviewTab } from "@/components/registers/useOverviewUrl";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";

const TABS: { id: OverviewTab; label: string }[] = [
  { id: "overview", label: "கண்ணோட்டம் / Overview" },
  { id: "search", label: "தேடு & சேர் / Search & add" },
];

function RegistersTabs() {
  const { can } = useSession();
  const url = useOverviewUrl();
  return (
    <>
      <div role="tablist" className="flex gap-1 mb-4 border-b border-outline-variant">
        {TABS.map((t) => {
          const on = url.tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => url.set({ tab: t.id })}
              className={`px-4 py-2.5 text-sm font-bold -mb-px border-b-2 ${on ? "text-primary border-primary" : "text-on-surface-variant border-transparent"}`}
            >
              {t.label}
            </button>
          );
        })}
      </div>
      {url.tab === "overview" ? (
        <RegistersOverview />
      ) : (
        <div className="bg-surface-container-lowest rounded-xl p-4 sm:p-5 max-w-5xl shadow-sm">
          <RegisterSearch canCreate={can(P.register.create)} />
        </div>
      )}
    </>
  );
}

export default function RegistersPage() {
  const { can } = useSession();
  const title = "பதிவேடுகள் / Registers";
  if (!can(P.register.read)) return <NoAccess title={title} />;
  return (
    <PageShell title={title} subtitle="பங்கின் திருவருட்சாதனப் பதிவேடுகள் / The parish sacramental registers">
      <Suspense fallback={null}>
        <RegistersTabs />
      </Suspense>
    </PageShell>
  );
}
