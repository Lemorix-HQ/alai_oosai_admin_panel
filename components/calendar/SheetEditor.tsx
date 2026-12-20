"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { formatDateTimeIST } from "@/lib/utils";
import Bi from "@/components/liturgy/Bi";
import { FormError, NOT_TAMIL, TAMIL_RE } from "@/components/liturgy/shared";
import { usePublishSheet, useUpdateSheet } from "@/hooks/useParishCalendar";
import type { AnnouncementSheet, SheetSectionData } from "@/src/types/calendar";
import SheetSection from "./SheetSection";

const btn = "px-4 py-2 rounded-lg text-sm font-bold disabled:opacity-50";
const primary = { backgroundColor: "var(--primary)", color: "var(--on-primary)" };
const outline = { border: "1px solid var(--outline-variant)", color: "var(--on-surface)", backgroundColor: "var(--surface-container-lowest)" };

/** Empty lines are dropped before sending (the server would too); a line with text must be Tamil. */
function cleaned(sections: SheetSectionData[]): { sections: SheetSectionData[]; error: string | null } {
  const out = sections
    .map((s) => ({ ...s, lines: s.lines.map((l) => ({ ...l, text_ta: l.text_ta.trim() })).filter((l) => l.text_ta) }))
    .filter((s) => s.lines.length > 0);
  // The line number is the one the reader sees in the section as it is now (empty lines counted).
  for (const s of sections) {
    for (let i = 0; i < s.lines.length; i++) {
      const t = s.lines[i].text_ta.trim();
      if (t && !TAMIL_RE.test(t)) return { sections: out, error: `${s.title_ta}, வரி ${i + 1} / line ${i + 1}: ${NOT_TAMIL}` };
    }
  }
  return { sections: out, error: null };
}

/**
 * Edits one sheet. The parent remounts it (by key) when the Sunday, the status or a regeneration changes it;
 * a plain save does not remount, so a failed save keeps the edits. Notices live in the parent so they survive that.
 */
export default function SheetEditor({
  sheet, onDirtyChange, onNotice,
}: { sheet: AnnouncementSheet; onDirtyChange: (dirty: boolean) => void; onNotice: (msg: string | null) => void }) {
  const update = useUpdateSheet();
  const publish = usePublishSheet();
  const [sections, setSections] = useState<SheetSectionData[]>(sheet.sections);
  const [error, setError] = useState<string | null>(null);
  const final = sheet.status === "final";
  const published = Boolean(sheet.announcement_id);
  const dirty = JSON.stringify(sections) !== JSON.stringify(sheet.sections);
  useEffect(() => { onDirtyChange(dirty); }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);
  const busy = update.isPending || publish.isPending;

  async function send(payload: { sections?: SheetSectionData[]; status?: "draft" | "final" }, done: string) {
    setError(null); onNotice(null);
    const res = await update.mutateAsync({ sunday: sheet.sunday, payload });
    if (res.success) {
      if (payload.sections) setSections(res.data?.sections ?? payload.sections);
      onNotice(done);
    } else setError(res.message || "சேமிக்க முடியவில்லை / Could not save");
  }
  function withSections(status?: "final") {
    // Finalise sends the sections only when they were edited; otherwise the server's copy stands.
    if (status && !dirty) return { status };
    const c = cleaned(sections);
    if (c.error) { setError(c.error); return null; }
    return { sections: c.sections, ...(status ? { status } : {}) };
  }
  async function save() { const p = withSections(); if (p) await send(p, "சேமிக்கப்பட்டது / Saved"); }
  async function finalise() { const p = withSections("final"); if (p) await send(p, "இறுதி செய்யப்பட்டது / Finalised"); }
  async function reopen() { await send({ status: "draft" }, "மீண்டும் வரைவாகத் திறக்கப்பட்டது / Reopened as a draft"); }
  async function doPublish() {
    setError(null); onNotice(null);
    const res = await publish.mutateAsync(sheet.sunday);
    if (res.success) onNotice("ஆப்பில் வெளியிடப்பட்டது / Published to the app");
    else setError(res.message || "வெளியிட முடியவில்லை / Could not publish");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="px-2.5 py-1 rounded-full text-xs font-bold" style={final ? { backgroundColor: "var(--success-container)", color: "var(--on-success-container)" } : { backgroundColor: "var(--warning-container)", color: "var(--on-warning-container)" }}>
          {final ? "இறுதி / Final" : "வரைவு / Draft"}
        </span>
        {published && <span className="px-2.5 py-1 rounded-full text-xs font-bold" style={{ backgroundColor: "var(--primary-container)", color: "var(--on-primary-container)" }}>ஆப்பில் வெளியிடப்பட்டது / Published</span>}
        <div className="flex-1" />
        {!final && (
          <>
            <button type="button" className={btn} style={outline} disabled={busy || !dirty} onClick={save}><Bi ta="சேமி" en="Save" /></button>
            <ConfirmDialog
              tone="primary"
              trigger={<button type="button" className={btn} style={primary} disabled={busy}><Bi ta="இறுதி செய்" en="Finalise" /></button>}
              title="இறுதி செய்யவா? / Finalise this sheet?"
              message="இறுதி செய்த பின் திருத்த முடியாது; மீண்டும் வரைவாகத் திறக்கலாம். / It will be locked for editing; you can reopen it as a draft until it is published."
              confirmLabel="இறுதி செய் / Finalise"
              cancelLabel="ரத்து / Cancel"
              onConfirm={finalise}
            />
          </>
        )}
        {final && !published && <button type="button" className={btn} style={outline} disabled={busy} onClick={reopen}><Bi ta="மீண்டும் திற" en="Reopen" /></button>}
        <Link href={`/sunday-announcements/print?sunday=${sheet.sunday}`} target="_blank" className={btn} style={outline}><Bi ta="அச்சிடு" en="Print" /></Link>
        {final && !published && (
          <ConfirmDialog
            tone="primary"
            trigger={<button type="button" className={btn} style={primary} disabled={busy}><Bi ta="ஆப்பில் வெளியிடு" en="Publish to app" /></button>}
            title="ஆப்பில் வெளியிடவா? / Publish to the app?"
            message="இதைத் திரும்பப் பெற முடியாது. / This cannot be withdrawn."
            confirmLabel="வெளியிடு / Publish"
            cancelLabel="ரத்து / Cancel"
            onConfirm={doPublish}
          />
        )}
      </div>
      {sheet.generated_at && <p className="text-xs text-on-surface-variant">உருவாக்கியது / Generated {formatDateTimeIST(sheet.generated_at)}</p>}
      {!final && dirty && <p className="text-xs text-on-surface-variant">சேமிக்கப்படாத மாற்றங்கள் உள்ளன. / You have unsaved changes (Print shows the saved sheet).</p>}
      <FormError message={error} />
      {sections.length === 0 && <p className="text-sm text-on-surface-variant"><Bi ta="இந்த வாரம் அறிவிக்க எதுவும் இல்லை" en="Nothing to announce this week" /></p>}
      {sections.map((s, i) => (
        <SheetSection key={s.key} section={s} disabled={final} onChange={(next) => setSections(sections.map((x, j) => (j === i ? next : x)))} />
      ))}
    </div>
  );
}
