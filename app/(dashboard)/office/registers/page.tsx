"use client";

import { Suspense, useRef, type KeyboardEvent } from "react";
import Bi from "@/components/liturgy/Bi";
import PageShell from "@/components/ui/PageShell";
import NoAccess from "@/components/office/NoAccess";
import RegisterSearch from "@/components/office/RegisterSearch";
import RegistersOverview from "@/components/registers/RegistersOverview";
import { useOverviewUrl, type OverviewTab } from "@/components/registers/useOverviewUrl";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";

const TABS: { id: OverviewTab; ta: string; en: string }[] = [
  { id: "overview", ta: "கண்ணோட்டம்", en: "Overview" },
  { id: "search", ta: "தேடு & சேர்", en: "Search & add" },
];

function RegistersTabs() {
  const { can } = useSession();
  const url = useOverviewUrl();
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Arrow keys, Home and End move between tabs and select the one they land on.
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const i = TABS.findIndex((t) => t.id === url.tab);
    const last = TABS.length - 1;
    const to =
      e.key === "ArrowRight" ? (i + 1) % TABS.length
      : e.key === "ArrowLeft" ? (i + last) % TABS.length
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : -1;
    if (to < 0) return;
    e.preventDefault();
    url.set({ tab: TABS[to].id });
    refs.current[TABS[to].id]?.focus();
  }

  return (
    <>
      <div
        role="tablist"
        aria-label="பதிவேடுகள் பிரிவுகள் / Registers sections"
        onKeyDown={onKeyDown}
        className="flex gap-1 mb-4 border-b border-outline-variant"
      >
        {TABS.map((t) => {
          const on = url.tab === t.id;
          return (
            <button
              key={t.id}
              ref={(el) => { refs.current[t.id] = el; }}
              id={`registers-tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls={`registers-panel-${t.id}`}
              tabIndex={on ? 0 : -1}
              onClick={() => url.set({ tab: t.id })}
              className={`px-4 py-2.5 text-sm font-bold -mb-px border-b-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${on ? "text-primary border-primary" : "text-on-surface-variant border-transparent"}`}
            >
              <Bi ta={t.ta} en={t.en} />
            </button>
          );
        })}
      </div>
      <div role="tabpanel" id={`registers-panel-${url.tab}`} aria-labelledby={`registers-tab-${url.tab}`}>
        {url.tab === "overview" ? (
          <RegistersOverview />
        ) : (
          <div className="bg-surface-container-lowest rounded-xl p-4 sm:p-5 max-w-5xl shadow-sm">
            <RegisterSearch canCreate={can(P.register.create)} />
          </div>
        )}
      </div>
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
