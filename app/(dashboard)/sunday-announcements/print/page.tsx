"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import PageShell from "@/components/ui/PageShell";
import EmptyState from "@/components/ui/EmptyState";
import Bi from "@/components/liturgy/Bi";
import { FormError } from "@/components/liturgy/shared";
import { NO_SHEET, useSheet } from "@/hooks/useParishCalendar";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import { getParishNamesAction } from "@/src/actions/parishes.actions";
import { formatDate } from "@/lib/utils";

/** Printing hides the sidebar and header (the shell's aside and header) and prints only the sheet. */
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

function PrintView() {
  const { can, user } = useSession();
  const sunday = useSearchParams().get("sunday") ?? "";
  const allowed = can(P.calendar.manage);
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(sunday);
  const q = useSheet(allowed && valid ? sunday : undefined);
  const { data: parish } = useQuery({
    queryKey: ["parish-name", user?.parish_id],
    queryFn: () => getParishNamesAction(user!.parish_id as string),
    enabled: Boolean(user?.parish_id) && allowed,
  });

  const title = "ஞாயிறு அறிவிப்புகள் / Sunday announcements";
  if (!allowed) {
    return (
      <PageShell title={title}>
        <div className="bg-surface-container-lowest rounded-xl border" style={{ borderColor: "var(--outline-variant)" }}>
          <EmptyState icon="lock" title="அனுமதி இல்லை / You do not have permission" description="இந்தப் பக்கத்தைப் பார்க்க அனுமதி இல்லை. / You are not allowed to view this page." />
        </div>
      </PageShell>
    );
  }
  if (!valid) return <PageShell title={title}><FormError message="ஞாயிறு குறிப்பிடப்படவில்லை / No Sunday chosen." /></PageShell>;

  const res = q.data;
  const sheet = res?.success ? res.data : null;
  const missing = res && !res.success && NO_SHEET.test(res.message ?? "");
  const failed = res && !res.success && !missing;

  return (
    <PageShell
      title={title}
      breadcrumb={[{ href: "/sunday-announcements", label: title }, { label: "அச்சிடு / Print" }]}
      action={sheet ? (
        <button type="button" aria-label="அச்சிடு / Print" onClick={() => window.print()} className="no-print px-5 py-2.5 rounded-lg text-sm font-bold" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
          <Bi ta="அச்சிடு" en="Print" />
        </button>
      ) : undefined}
    >
      <style>{PRINT_CSS}</style>
      {q.isLoading && <p className="text-sm text-on-surface-variant">…</p>}
      {failed && <FormError message={res?.message || "ஏற்ற முடியவில்லை / Could not load"} />}
      {missing && <FormError message="இந்த ஞாயிறுக்கு தாள் இல்லை / No sheet for this Sunday." />}
      {sheet && (
        <article className="force-light sheet bg-surface-container-lowest rounded-xl border p-8 max-w-3xl mx-auto" style={{ borderColor: "var(--outline-variant)" }}>
          <div className="sheet-title text-center border-b pb-4 mb-5" style={{ borderColor: "var(--outline-variant)" }}>
            {parish && <p className="text-lg font-bold">{parish.name_ta || parish.name}</p>}
            <h2 className="text-2xl font-bold mt-1">{formatDate(sunday)} ஞாயிறு அறிவிப்புகள்</h2>
            {sheet.status === "draft" && <p className="text-[11px] text-on-surface-variant mt-1">வரைவு / Draft</p>}
            {sheet.status === "draft" && <p className="no-print text-xs text-on-warning-container mt-1">வரைவு — இன்னும் இறுதி செய்யப்படவில்லை / Draft, not finalised</p>}
          </div>
          {sheet.sections.map((s) => (
            <section key={s.key} className="sheet-group mb-6">
              <h3 className="font-bold text-lg border-b pb-1 mb-2" style={{ borderColor: "var(--outline-variant)" }}>{s.title_ta}</h3>
              <ol className="list-decimal pl-6 space-y-1">
                {s.lines.map((l, i) => <li key={i} className="text-base leading-snug">{l.text_ta}</li>)}
              </ol>
            </section>
          ))}
        </article>
      )}
    </PageShell>
  );
}

export default function SundayPrintPage() {
  return <Suspense fallback={null}><PrintView /></Suspense>;
}
