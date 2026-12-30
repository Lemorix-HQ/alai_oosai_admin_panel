"use client";

import { useState } from "react";
import Link from "next/link";
import Bi from "@/components/liturgy/Bi";
import StatusPill, { type Tone } from "@/components/ui/StatusPill";
import type { OpenCorrection } from "@/types/office";
import { useRegisterEntry } from "@/hooks/useOffice";
import { correctionLabel } from "@/src/lib/correction-fields";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import CorrectionForm, { englishNameField } from "./CorrectionForm";

const PILL: Record<string, { ta: string; en: string; tone: Tone }> = {
  pending_assistant: { ta: "உதவிப் பங்குத்தந்தைக்காக", en: "Waiting for the assistant priest", tone: "warning" },
  pending_priest: { ta: "பங்குத்தந்தைக்காக", en: "Waiting for the parish priest", tone: "warning" },
};
const btn = "px-3 py-1.5 rounded-lg text-xs font-bold border border-outline-variant text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary";

/**
 * What the office can do about one register entry: propose a correction, see what is already open,
 * and be told when the entry has no English name. `mode="warning"` shows only the warning, for the
 * print preview. Advisory only: nothing here blocks issuing.
 */
export default function EntryCorrections({
  entryId, mode = "full", warnings, openCorrections, issued,
}: {
  entryId: string;
  mode?: "full" | "warning";
  /** Override the live entry's warnings: for an issued certificate, those of the snapshot that prints. */
  warnings?: string[];
  /** Override the live entry's open requests (the print response carries its own). */
  openCorrections?: OpenCorrection[];
  /** The certificate is already issued: say that a correction will not change it. */
  issued?: boolean;
}) {
  const { can } = useSession();
  const canCorrect = can(P.register.correct);
  const q = useRegisterEntry(entryId, can(P.register.read));
  const [form, setForm] = useState<{ field?: string } | null>(null);
  const [sent, setSent] = useState(false);
  const detail = q.data?.data;
  const entry = detail?.entry;
  // The warning can come from the caller (the issued snapshot), so it shows even to someone who
  // cannot read the live entry; only the correction form needs the entry.
  const noEnglish = (warnings ?? detail?.warnings ?? []).includes("no_english_name");

  const warning = noEnglish && (
    <div className="no-print rounded-lg p-3 text-sm space-y-2" style={{ backgroundColor: "var(--warning-container)", color: "var(--on-warning-container)" }}>
      <p>
        <b><Bi ta="இந்தப் பதிவில் ஆங்கிலப் பெயர் இல்லை; அச்சிடப்படும் சான்றிதழில் தமிழ்ப் பெயர் வரும்." en="This entry has no English name; the printed certificate will show the Tamil." /></b>
      </p>
      {issued && (
        <p className="text-xs">
          <Bi ta="திருத்தம் இனி வழங்கப்படும் சான்றிதழ்களை மட்டுமே மாற்றும்; வழங்கிய சான்றிதழை ரத்து செய்து மீண்டும் வழங்க வேண்டும்." en="A correction changes only certificates issued afterwards; an issued certificate must be revoked and reissued." />
        </p>
      )}
      {entry && canCorrect && !form && (
        <button type="button" className={btn} onClick={() => { setSent(false); setForm({ field: englishNameField(entry.register_type, entry) }); }}>
          <Bi ta="ஆங்கிலப் பெயரைச் சேர்" en="Add English name" />
        </button>
      )}
    </div>
  );

  if (!entry) return warning ? <div className="space-y-3">{warning}</div> : null;
  const open = openCorrections ?? detail.open_corrections ?? [];

  if (mode === "warning") {
    return (
      <div className="space-y-3">
        {warning}
        {form && (
          <div className="no-print">
            <CorrectionForm entryId={entryId} registerType={entry.register_type} current={entry} presetField={form.field}
              openCorrections={open} onDone={() => { setForm(null); setSent(true); }} onCancel={() => setForm(null)} />
          </div>
        )}
        {sent && <p role="status" className="no-print text-sm"><Bi ta="திருத்தக் கோரிக்கை அனுப்பப்பட்டது" en="Correction request sent" /></p>}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {warning}
      {open.length > 0 && (
        <div className="text-sm space-y-1">
          <p className="font-bold text-on-surface-variant">
            <Bi ta="இந்தப் பதிவுக்கு ஒரு திருத்தம் நிலுவையில் உள்ளது" en="A correction is pending for this entry" />
          </p>
          <ul className="space-y-1">
            {open.map((o) => {
              const l = correctionLabel(o.field);
              const s = PILL[o.status];
              return (
                <li key={o.id} className="flex flex-wrap items-center gap-2">
                  <Link href="/office/registers/corrections" className="underline" style={{ color: "var(--primary)" }}>{l.ta} / {l.en}</Link>
                  <StatusPill label={s ? `${s.ta} / ${s.en}` : o.status} tone={s?.tone ?? "neutral"} />
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {sent && <p role="status" className="text-sm"><Bi ta="திருத்தக் கோரிக்கை அனுப்பப்பட்டது" en="Correction request sent" /></p>}
      {canCorrect && !form && (
        <button type="button" className={btn} onClick={() => { setSent(false); setForm({}); }}>
          <Bi ta="இந்தப் பதிவைத் திருத்து" en="Correct this entry" />
        </button>
      )}
      {form && (
        <CorrectionForm entryId={entryId} registerType={entry.register_type} current={entry} presetField={form.field}
          openCorrections={open} onDone={() => { setForm(null); setSent(true); }} onCancel={() => setForm(null)} />
      )}
    </div>
  );
}
