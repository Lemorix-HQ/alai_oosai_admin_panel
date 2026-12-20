"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import PageShell from "@/components/ui/PageShell";
import EmptyState from "@/components/ui/EmptyState";
import Bi from "@/components/liturgy/Bi";
import { FormError } from "@/components/liturgy/shared";
import { useReadingSheet } from "@/hooks/useLiturgy";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import { getParishNamesAction } from "@/src/actions/parishes.actions";
import { formatDate } from "@/lib/utils";

/** Printing hides the sidebar and header (the shell's aside and header), and lets names flow across pages. */
const PRINT_CSS = `
.sheet { font-family: "Noto Sans Tamil", "Latha", "Tamil Sangam MN", "Nirmala UI", Inter, sans-serif; }
@media print {
  @page { size: A4; margin: 15mm; }
  aside, header, .no-print { display: none !important; }
  main > div > :not(.sheet) { display: none !important; }
  main { margin: 0 !important; padding: 0 !important; min-height: 0 !important; }
  body, main > div { background: var(--surface-container-lowest) !important; }
  main > div { padding: 0 !important; min-height: 0 !important; }
  .sheet { border: 0 !important; box-shadow: none !important; padding: 0 !important; }
  .sheet-group h3 { break-after: avoid; }
  .sheet-title { break-after: avoid; }
  .sheet li { break-inside: avoid; }
}
`;

function ReadingSheetView() {
  const { can, user } = useSession();
  const sp = useSearchParams();
  const date = sp.get("date") ?? "";
  const slotId = sp.get("slot_id") ?? undefined;
  const exceptionId = sp.get("exception_id") ?? undefined;
  const allowed = can(P.liturgy.manage);
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(date) && Boolean(slotId || exceptionId);
  const { data: res, isLoading, isError, error } = useReadingSheet(allowed && valid ? { date, slot_id: slotId, exception_id: exceptionId } : undefined);
  const { data: parish } = useQuery({
    queryKey: ["parish-name", user?.parish_id],
    queryFn: () => getParishNamesAction(user!.parish_id as string),
    enabled: Boolean(user?.parish_id) && allowed,
  });

  const title = "வாசிப்புத் தாள் / Reading sheet";
  if (!allowed) {
    return (
      <PageShell title={title}>
        <div className="bg-surface-container-lowest rounded-xl border" style={{ borderColor: "var(--outline-variant)" }}>
          <EmptyState icon="lock" title="அனுமதி இல்லை / You do not have permission" description="இந்தப் பக்கத்தைப் பார்க்க அனுமதி இல்லை. / You are not allowed to view this page." />
        </div>
      </PageShell>
    );
  }
  if (!valid) {
    return (
      <PageShell title={title}>
        <FormError message="திருப்பலி குறிப்பிடப்படவில்லை / No Mass chosen. Open this from the calendar." />
      </PageShell>
    );
  }

  const sheet = res?.data;
  const mass = sheet?.mass ?? null;
  const gone = !isLoading && !isError && res?.success && !mass;
  const failed = !isLoading && !isError && res && !res.success;

  return (
    <PageShell
      title={title}
      breadcrumb={[{ href: "/mass-intentions", label: "திருப்பலி கருத்துகள் / Mass intentions" }, { label: "வாசிப்புத் தாள் / Reading sheet" }]}
      action={
        mass ? (
          <button type="button" aria-label="அச்சிடு / Print" onClick={() => window.print()} className="no-print px-5 py-2.5 rounded-lg text-sm font-bold" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
            <Bi ta="அச்சிடு" en="Print" />
          </button>
        ) : undefined
      }
    >
      <style>{PRINT_CSS}</style>
      {isLoading && <p className="text-sm text-on-surface-variant">…</p>}
      {isError && <FormError message={error instanceof Error ? error.message : "ஏற்ற முடியவில்லை / Could not load"} />}
      {failed && <FormError message={res?.message || "ஏற்ற முடியவில்லை / Could not load"} />}
      {gone && (
        <div className="bg-surface-container-lowest rounded-xl border p-6" style={{ borderColor: "var(--outline-variant)" }}>
          <p className="font-bold" style={{ color: "var(--on-error-container)" }}>இந்தத் திருப்பலி இனி இல்லை (ரத்து செய்யப்பட்டது அல்லது நீக்கப்பட்டது)</p>
          <p className="text-sm text-on-surface-variant">This Mass is no longer held (cancelled or removed). Nothing to print.</p>
        </div>
      )}
      {mass && sheet && (
        <article className="force-light sheet bg-surface-container-lowest rounded-xl border p-8 max-w-3xl mx-auto" style={{ borderColor: "var(--outline-variant)" }}>
          <div className="sheet-title text-center border-b pb-4 mb-5" style={{ borderColor: "var(--outline-variant)" }}>
            {parish && (
              <>
                <p className="text-lg font-bold">{parish.name_ta || parish.name}</p>
                {parish.name_ta && parish.name_ta !== parish.name && <p className="text-sm text-on-surface-variant">{parish.name}</p>}
              </>
            )}
            <h2 className="text-2xl font-bold mt-1">{mass.name_ta}</h2>
            {mass.name_en && <p className="text-sm text-on-surface-variant">{mass.name_en}</p>}
            <p className="mt-1 text-base">{formatDate(date)} · {mass.time}</p>
          </div>
          {sheet.groups.length === 0 ? (
            <p className="text-center text-on-surface-variant"><Bi ta="பெயர்கள் இல்லை" en="No names booked" className="items-center" /></p>
          ) : (
            sheet.groups.map((g, i) => (
              <section key={i} className="sheet-group mb-6">
                <h3 className="font-bold text-lg border-b pb-1 mb-2" style={{ borderColor: "var(--outline-variant)" }}>
                  {g.reason_ta ?? "—"}
                  {g.reason_en && <span className="ml-2 text-xs font-normal text-on-surface-variant">{g.reason_en}</span>}
                </h3>
                <ol className="list-decimal pl-6 space-y-1">
                  {g.names.map((n, j) => (
                    <li key={j} className="text-lg leading-snug">
                      {n.name_ta}
                      {n.name_en && <span className="ml-2 text-xs text-on-surface-variant">{n.name_en}</span>}
                    </li>
                  ))}
                </ol>
              </section>
            ))
          )}
        </article>
      )}
    </PageShell>
  );
}

export default function ReadingSheetPage() {
  return (
    <Suspense fallback={null}>
      <ReadingSheetView />
    </Suspense>
  );
}
