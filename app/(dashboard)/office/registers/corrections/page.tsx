"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import Bi from "@/components/liturgy/Bi";
import PageShell from "@/components/ui/PageShell";
import EmptyState from "@/components/ui/EmptyState";
import NoAccess from "@/components/office/NoAccess";
import CorrectionCard from "@/components/office/CorrectionCard";
import { useCorrections, useCorrectionCounts } from "@/hooks/useOffice";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import type { CorrectionStatus } from "@/types/office";

type TabId = "waiting" | "mine" | "closed";
const TABS: { id: TabId; ta: string; en: string }[] = [
  { id: "waiting", ta: "எனக்காகக் காத்திருப்பவை", en: "Waiting for me" },
  { id: "mine", ta: "நான் எழுப்பியவை", en: "Raised by me" },
  { id: "closed", ta: "முடிந்தவை", en: "Closed" },
];
const CLOSED: { id: CorrectionStatus; ta: string; en: string }[] = [
  { id: "applied", ta: "செயல்படுத்தப்பட்டவை", en: "Applied" },
  { id: "rejected", ta: "நிராகரிக்கப்பட்டவை", en: "Rejected" },
  { id: "cancelled", ta: "திரும்பப் பெற்றவை", en: "Cancelled" },
  { id: "stale", ta: "காலாவதியானவை", en: "Stale" },
];

function CorrectionsTabs() {
  const { can } = useSession();
  const canApprove = can(P.register.correctApprove);
  const canReview = can(P.register.correctReview);
  const canAct = canApprove || canReview;

  const [tab, setTab] = useState<TabId>(canAct ? "waiting" : "mine");
  const [closed, setClosed] = useState<CorrectionStatus>("applied");
  const [page, setPage] = useState(1);
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [actionError, setActionError] = useState<string | null>(null);
  const counts = useCorrectionCounts(canAct || can(P.register.correct));

  // The server decides what waits on the viewer, by the same rule as the tab's count.
  const query =
    tab === "waiting" ? { waiting_for_me: true, page }
    : tab === "mine" ? { mine: true, page }
    : { status: closed, page };
  const list = useCorrections(query, tab !== "waiting" || canAct);

  const rows = list.data?.data?.rows ?? [];
  const total = list.data?.data?.total ?? 0;
  const limit = 20;
  const pages = Math.max(1, Math.ceil(total / limit));
  const failed = list.data && !list.data.success ? list.data.message : null;

  function pick(t: TabId) { setTab(t); setPage(1); setActionError(null); }
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const i = TABS.findIndex((t) => t.id === tab);
    const last = TABS.length - 1;
    const to =
      e.key === "ArrowRight" ? (i + 1) % TABS.length
      : e.key === "ArrowLeft" ? (i + last) % TABS.length
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : -1;
    if (to < 0) return;
    e.preventDefault();
    pick(TABS[to].id);
    refs.current[TABS[to].id]?.focus();
  }

  const nav = "px-3 py-1.5 rounded-lg text-xs font-bold border border-outline-variant text-on-surface disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary";

  return (
    <>
      <div role="tablist" aria-label="திருத்தங்கள் பிரிவுகள் / Corrections sections" onKeyDown={onKeyDown} className="flex gap-1 mb-4 border-b border-outline-variant overflow-x-auto">
        {TABS.map((t) => {
          const on = tab === t.id;
          const n = t.id === "waiting" ? counts.data?.data?.waiting_for_me ?? 0 : t.id === "mine" ? counts.data?.data?.raised_by_me_open ?? 0 : 0;
          return (
            <button
              key={t.id}
              ref={(el) => { refs.current[t.id] = el; }}
              id={`corrections-tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls={`corrections-panel-${t.id}`}
              tabIndex={on ? 0 : -1}
              onClick={() => pick(t.id)}
              className={`px-4 py-2.5 text-sm font-bold -mb-px border-b-2 inline-flex items-center gap-2 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${on ? "text-primary border-primary" : "text-on-surface-variant border-transparent"}`}
            >
              <Bi ta={t.ta} en={t.en} />
              {n > 0 && <span className="rounded-full px-2 py-0.5 text-xs font-bold" style={{ backgroundColor: "var(--primary-container)", color: "var(--on-primary-container)" }}>{n}</span>}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" id={`corrections-panel-${tab}`} aria-labelledby={`corrections-tab-${tab}`} className="space-y-3 max-w-4xl">
        {tab === "closed" && (
          <div role="group" aria-label="நிலை / Status" className="flex flex-wrap gap-2">
            {CLOSED.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={closed === c.id}
                onClick={() => { setClosed(c.id); setPage(1); }}
                className={`rounded-full px-3 py-1 text-xs font-bold border focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${closed === c.id ? "text-primary border-primary" : "text-on-surface-variant border-outline-variant"}`}
              >
                {c.ta} / {c.en}
              </button>
            ))}
          </div>
        )}

        {actionError && (
          <div role="alert" className="flex items-start justify-between gap-3 rounded-lg border border-outline-variant px-3 py-2 text-sm font-semibold" style={{ color: "var(--error)" }}>
            <span>{actionError}</span>
            <button type="button" onClick={() => setActionError(null)} aria-label="மூடு / Dismiss" className="text-xs font-bold text-on-surface-variant focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded">
              ✕
            </button>
          </div>
        )}
        {failed && <p role="alert" className="text-sm font-semibold" style={{ color: "var(--error)" }}>{failed}</p>}
        {list.isError && <p role="alert" className="text-sm font-semibold" style={{ color: "var(--error)" }}>பட்டியலை ஏற்ற முடியவில்லை / Could not load the list</p>}
        {list.isLoading && <p className="text-sm text-on-surface-variant" role="status">ஏற்றுகிறது… / Loading…</p>}

        {!list.isLoading && !failed && rows.length === 0 && (
          <div className="bg-surface-container-lowest rounded-xl shadow-sm">
            <EmptyState
              icon="fact_check"
              title="எதுவும் இல்லை / Nothing here"
              description={tab === "waiting" ? "உங்கள் ஒப்புதலுக்குக் காத்திருப்பவை இல்லை. / Nothing is waiting for your decision." : "இந்தப் பிரிவில் திருத்தங்கள் இல்லை. / No corrections in this section."}
            />
          </div>
        )}

        {rows.map((r) => <CorrectionCard key={r._id} request={r} onError={setActionError} />)}

        {total > limit && (
          <div className="flex items-center gap-3 pt-2">
            <button type="button" className={nav} disabled={page <= 1} onClick={() => setPage(page - 1)}>முந்தைய / Previous</button>
            <span className="text-xs text-on-surface-variant" aria-live="polite">{page} / {pages}</span>
            <button type="button" className={nav} disabled={page >= pages} onClick={() => setPage(page + 1)}>அடுத்த / Next</button>
          </div>
        )}
      </div>
    </>
  );
}

export default function CorrectionsPage() {
  const { can } = useSession();
  const title = "திருத்தங்கள் / Corrections";
  if (!can(P.register.correct)) return <NoAccess title={title} />;
  return (
    <PageShell title={title} subtitle="பதிவேட்டுப் பதிவுகளின் திருத்தக் கோரிக்கைகள் / Requests to correct register entries">
      <CorrectionsTabs />
    </PageShell>
  );
}
