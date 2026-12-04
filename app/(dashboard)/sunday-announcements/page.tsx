"use client";

import { useState } from "react";
import PageShell from "@/components/ui/PageShell";
import EmptyState from "@/components/ui/EmptyState";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { DateInput } from "@/components/ui/Field";
import Bi from "@/components/liturgy/Bi";
import { FormError } from "@/components/liturgy/shared";
import SheetEditor from "@/components/calendar/SheetEditor";
import { NO_SHEET, useGenerateSheet, useSheet } from "@/hooks/useParishCalendar";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";

const isSunday = (iso: string) => /^\d{4}-\d{2}-\d{2}$/.test(iso) && new Date(`${iso}T00:00:00Z`).getUTCDay() === 0;

/** The coming Sunday (today, if it is one) by the parish's clock, not the browser's. */
function comingSunday(): string {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + ((7 - d.getUTCDay()) % 7));
  return d.toISOString().slice(0, 10);
}

export default function SundayAnnouncementsPage() {
  const { can } = useSession();
  const allowed = can(P.calendar.manage);
  const [sunday, setSunday] = useState(comingSunday);
  const [error, setError] = useState<string | null>(null);
  const valid = isSunday(sunday);
  const sheetQ = useSheet(valid ? sunday : undefined, allowed);
  const generate = useGenerateSheet();

  const res = sheetQ.data;
  const sheet = res?.success ? res.data ?? null : null;
  const missing = res && !res.success && NO_SHEET.test(res.message ?? "");
  const loadError = res && !res.success && !missing ? res.message : null;

  async function run(confirmReplace: boolean) {
    setError(null);
    const r = await generate.mutateAsync({ sunday, confirmReplace });
    if (!r.success) setError(r.message || "உருவாக்க முடியவில்லை / Could not generate");
  }

  const title = "ஞாயிறு அறிவிப்புகள் / Sunday announcements";
  if (!allowed) {
    return (
      <PageShell title={title}>
        <div className="bg-white rounded-xl border" style={{ borderColor: "#e2e8f0" }}>
          <EmptyState icon="lock" title="அனுமதி இல்லை / You do not have permission" description="இந்தப் பக்கத்தைப் பார்க்க அனுமதி இல்லை. / You are not allowed to view this page." />
        </div>
      </PageShell>
    );
  }

  const genBtn = (
    <button type="button" disabled={!valid || generate.isPending || sheet?.status === "final"} className="px-4 py-2 rounded-lg text-sm font-bold disabled:opacity-50" style={{ backgroundColor: "#F59E0B", color: "#0D5C63" }}
      onClick={sheet?.edited ? undefined : () => run(false)}>
      {generate.isPending ? "…" : sheet ? <Bi ta="மீண்டும் உருவாக்கு" en="Regenerate" /> : <Bi ta="உருவாக்கு" en="Generate" />}
    </button>
  );

  return (
    <PageShell title={title}>
      <div className="space-y-4 max-w-3xl">
        <div className="bg-white rounded-xl border p-4 flex flex-wrap items-end gap-3" style={{ borderColor: "#e2e8f0" }}>
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500"><Bi ta="ஞாயிறு" en="Sunday" /></span>
            <DateInput value={sunday} onValueChange={(v) => { setSunday(v); setError(null); }} className="mt-1 block px-3 py-2 rounded-lg border text-sm" style={{ borderColor: "#dce3e9" }} />
          </label>
          {sheet?.edited && sheet.status === "draft" ? (
            <ConfirmDialog
              tone="primary"
              trigger={genBtn}
              title="மாற்றங்கள் மாற்றப்படும் / Your edits will be replaced"
              message="இந்த வரைவில் நீங்கள் செய்த திருத்தங்கள் புதிய வரைவால் மாற்றப்படும். / The edits you made to this draft will be replaced by a fresh one."
              confirmLabel="மாற்று / Replace"
              cancelLabel="ரத்து / Cancel"
              onConfirm={() => run(true)}
            />
          ) : genBtn}
          <p className="text-xs text-slate-500 basis-full">அடுத்த திங்கள் முதல் அடுத்த ஞாயிறு வரை உள்ள வாரம் / Covers the Monday after this Sunday through the following Sunday.</p>
        </div>
        {sunday && !valid && <FormError message="இது ஞாயிற்றுக்கிழமை அல்ல / That date is not a Sunday" />}
        <FormError message={error ?? loadError ?? null} />
        {valid && sheetQ.isLoading && <p className="text-sm text-slate-500">…</p>}
        {valid && missing && !sheet && <p className="text-sm text-slate-500"><Bi ta="இந்த ஞாயிறுக்கு இன்னும் தாள் இல்லை; உருவாக்கவும்." en="No sheet for this Sunday yet; generate one." /></p>}
        {sheet && <SheetEditor key={`${sheet.sunday}-${sheet.updatedAt ?? ""}-${sheet.status}`} sheet={sheet} />}
      </div>
    </PageShell>
  );
}
