"use client";

import { useState } from "react";
import Link from "next/link";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Bi from "@/components/liturgy/Bi";
import { FormError, NOT_TAMIL, TAMIL_RE } from "@/components/liturgy/shared";
import { usePublishSheet, useUpdateSheet } from "@/hooks/useParishCalendar";
import type { AnnouncementSheet, SheetSectionData } from "@/src/types/calendar";
import SheetSection from "./SheetSection";

const btn = "px-4 py-2 rounded-lg text-sm font-bold disabled:opacity-50";
const primary = { backgroundColor: "#F59E0B", color: "#0D5C63" };
const outline = { border: "1px solid #dce3e9", color: "#2c3338", backgroundColor: "#fff" };

/** Empty lines are dropped before sending (the server would too); a line with text must be Tamil. */
function cleaned(sections: SheetSectionData[]): { sections: SheetSectionData[]; error: string | null } {
  const out = sections
    .map((s) => ({ ...s, lines: s.lines.map((l) => ({ ...l, text_ta: l.text_ta.trim() })).filter((l) => l.text_ta) }))
    .filter((s) => s.lines.length > 0);
  for (const s of out) for (const l of s.lines) if (!TAMIL_RE.test(l.text_ta)) return { sections: out, error: `${s.title_ta}: ${NOT_TAMIL}` };
  return { sections: out, error: null };
}

/** Edits one sheet. The parent remounts it (by key) whenever the server's copy changes. */
export default function SheetEditor({ sheet }: { sheet: AnnouncementSheet }) {
  const update = useUpdateSheet();
  const publish = usePublishSheet();
  const [sections, setSections] = useState<SheetSectionData[]>(sheet.sections);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const final = sheet.status === "final";
  const published = Boolean(sheet.announcement_id);
  const dirty = JSON.stringify(sections) !== JSON.stringify(sheet.sections);
  const busy = update.isPending || publish.isPending;

  async function send(payload: { sections?: SheetSectionData[]; status?: "draft" | "final" }, done: string) {
    setError(null); setNotice(null);
    const res = await update.mutateAsync({ sunday: sheet.sunday, payload });
    if (res.success) setNotice(done); else setError(res.message || "சேமிக்க முடியவில்லை / Could not save");
  }
  function withSections(status?: "final") {
    const c = cleaned(sections);
    if (c.error) { setError(c.error); return null; }
    return { sections: c.sections, ...(status ? { status } : {}) };
  }
  async function save() { const p = withSections(); if (p) await send(p, "சேமிக்கப்பட்டது / Saved"); }
  async function finalise() { const p = withSections("final"); if (p) await send(p, "இறுதி செய்யப்பட்டது / Finalised"); }
  async function reopen() { await send({ status: "draft" }, "மீண்டும் வரைவாகத் திறக்கப்பட்டது / Reopened as a draft"); }
  async function doPublish() {
    setError(null); setNotice(null);
    const res = await publish.mutateAsync(sheet.sunday);
    if (res.success) setNotice(`ஆப்பில் வெளியிடப்பட்டது / Published to the app (${res.data?.announcement_id ?? ""})`);
    else setError(res.message || "வெளியிட முடியவில்லை / Could not publish");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="px-2.5 py-1 rounded-full text-xs font-bold" style={final ? { backgroundColor: "#dcfce7", color: "#166534" } : { backgroundColor: "#fef3c7", color: "#92400e" }}>
          {final ? "இறுதி / Final" : "வரைவு / Draft"}
        </span>
        {published && <span className="px-2.5 py-1 rounded-full text-xs font-bold" style={{ backgroundColor: "#dbeafe", color: "#1e40af" }}>ஆப்பில் வெளியிடப்பட்டது / Published</span>}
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
          <button type="button" className={btn} style={primary} disabled={busy} onClick={doPublish}><Bi ta="ஆப்பில் வெளியிடு" en="Publish to app" /></button>
        )}
      </div>
      {!final && dirty && <p className="text-xs text-slate-500">சேமிக்கப்படாத மாற்றங்கள் உள்ளன. / You have unsaved changes (Print shows the saved sheet).</p>}
      <FormError message={error} />
      {notice && <p role="status" className="text-sm px-3 py-2 rounded-lg" style={{ backgroundColor: "#dcfce7", color: "#166534" }}>{notice}</p>}
      {sections.length === 0 && <p className="text-sm text-slate-500"><Bi ta="இந்த வாரம் அறிவிக்க எதுவும் இல்லை" en="Nothing to announce this week" /></p>}
      {sections.map((s, i) => (
        <SheetSection key={s.key} section={s} disabled={final} onChange={(next) => setSections(sections.map((x, j) => (j === i ? next : x)))} />
      ))}
    </div>
  );
}
