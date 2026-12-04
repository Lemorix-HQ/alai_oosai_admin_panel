"use client";

import { useCallback, useEffect, useState } from "react";
import { todayIST } from "@/lib/utils";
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
  const today = todayIST();
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + ((7 - d.getUTCDay()) % 7));
  return d.toISOString().slice(0, 10);
}

export default function SundayAnnouncementsPage() {
  const { can } = useSession();
  const allowed = can(P.calendar.manage);
  const [sunday, setSunday] = useState(comingSunday);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  // A Sunday typed while edits are unsaved waits here until the reader confirms the switch.
  const [draft, setDraft] = useState<string | null>(null);
  const [generation, setGeneration] = useState(0);
  const onDirtyChange = useCallback((d: boolean) => setDirty(d), []);
  const valid = isSunday(sunday);
  const sheetQ = useSheet(valid ? sunday : undefined, allowed);
  const generate = useGenerateSheet();

  // Closing or reloading the tab would lose unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const shown = draft ?? sunday;
  const switching = draft !== null && draft !== sunday && isSunday(draft);
  const switchTo = () => { if (draft) { setSunday(draft); setDraft(null); setNotice(null); setError(null); } };

  const res = sheetQ.data;
  const sheet = res?.success ? res.data ?? null : null;
  const missing = res && !res.success && NO_SHEET.test(res.message ?? "");
  const loadError = res && !res.success && !missing ? res.message : null;

  async function run(confirmReplace: boolean) {
    setError(null); setNotice(null);
    const r = await generate.mutateAsync({ sunday, confirmReplace });
    if (!r.success) setError(r.message || "உருவாக்க முடியவில்லை / Could not generate");
    else setGeneration((g) => g + 1);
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

  const needsConfirm = Boolean(sheet && sheet.status === "draft" && (sheet.edited || dirty));
  const genBtn = (
    <button type="button" disabled={!valid || generate.isPending || sheet?.status === "final"} className="px-4 py-2 rounded-lg text-sm font-bold disabled:opacity-50" style={{ backgroundColor: "#F59E0B", color: "#0D5C63" }}
      onClick={needsConfirm ? undefined : () => run(false)}>
      {generate.isPending ? "…" : sheet ? <Bi ta="மீண்டும் உருவாக்கு" en="Regenerate" /> : <Bi ta="உருவாக்கு" en="Generate" />}
    </button>
  );

  return (
    <PageShell title={title}>
      <div className="space-y-4 max-w-3xl">
        <div className="bg-white rounded-xl border p-4 flex flex-wrap items-end gap-3" style={{ borderColor: "#e2e8f0" }}>
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500"><Bi ta="ஞாயிறு" en="Sunday" /></span>
            <DateInput value={shown} onValueChange={(v) => {
              if (dirty && v !== sunday) { setDraft(v); return; }
              setDraft(null); setSunday(v); setError(null); setNotice(null);
            }} className="mt-1 block px-3 py-2 rounded-lg border text-sm" style={{ borderColor: "#dce3e9" }} />
          </label>
          {switching && (dirty ? (
            <ConfirmDialog
              tone="primary"
              trigger={<button type="button" className="px-4 py-2 rounded-lg text-sm font-bold border" style={{ borderColor: "#dce3e9", color: "#0D5C63" }}><Bi ta="இந்த ஞாயிறுக்கு மாறு" en="Switch to this Sunday" /></button>}
              title="சேமிக்கப்படாத மாற்றங்கள் / Unsaved changes"
              message="சேமிக்காத திருத்தங்கள் இழக்கப்படும். / Your unsaved edits will be lost if you switch Sunday."
              confirmLabel="மாறு / Switch"
              cancelLabel="ரத்து / Cancel"
              onConfirm={switchTo}
            />
          ) : <button type="button" onClick={switchTo} className="px-4 py-2 rounded-lg text-sm font-bold border" style={{ borderColor: "#dce3e9", color: "#0D5C63" }}><Bi ta="இந்த ஞாயிறுக்கு மாறு" en="Switch to this Sunday" /></button>)}
          {needsConfirm ? (
            <ConfirmDialog
              tone="primary"
              trigger={genBtn}
              title="மாற்றங்கள் மாற்றப்படும் / Your edits will be replaced"
              message={dirty
                ? "சேமிக்காத திருத்தங்கள் உட்பட, இந்த வரைவில் நீங்கள் செய்த திருத்தங்கள் புதிய வரைவால் மாற்றப்படும். / The edits you made to this draft, including unsaved ones, will be replaced by a fresh one."
                : "இந்த வரைவில் நீங்கள் செய்த திருத்தங்கள் புதிய வரைவால் மாற்றப்படும். / The edits you made to this draft will be replaced by a fresh one."}
              confirmLabel="மாற்று / Replace"
              cancelLabel="ரத்து / Cancel"
              onConfirm={() => run(true)}
            />
          ) : genBtn}
          <p className="text-xs text-slate-500 basis-full">அடுத்த திங்கள் முதல் அடுத்த ஞாயிறு வரை உள்ள வாரம் / Covers the Monday after this Sunday through the following Sunday. (திருமண அறிவிப்புகள் இந்த ஞாயிறுக்கு / banns are for this Sunday)</p>
        </div>
        {shown && !isSunday(shown) && <FormError message="இது ஞாயிற்றுக்கிழமை அல்ல / That date is not a Sunday" />}
        <FormError message={error ?? loadError ?? null} />
        {valid && sheetQ.isLoading && <p className="text-sm text-slate-500">…</p>}
        {valid && missing && !sheet && <p className="text-sm text-slate-500"><Bi ta="இந்த ஞாயிறுக்கு இன்னும் தாள் இல்லை; உருவாக்கவும்." en="No sheet for this Sunday yet; generate one." /></p>}
        {notice && <p role="status" className="text-sm px-3 py-2 rounded-lg" style={{ backgroundColor: "#dcfce7", color: "#166534" }}>{notice}</p>}
        {sheet && <SheetEditor key={`${sheet.sunday}-${sheet.status}-${sheet.generated_at ?? ""}-${generation}`} sheet={sheet} onDirtyChange={onDirtyChange} onNotice={setNotice} />}
      </div>
    </PageShell>
  );
}
