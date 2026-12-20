"use client";

import SlideOver from "@/components/ui/SlideOver";
import Bi from "@/components/liturgy/Bi";
import { formatDate } from "@/lib/utils";
import type { OverlapRow } from "@/src/types/festival";

/** "These feast entries fall on festival days and will be replaced." Accepting sets them aside; cancelling the festival brings them back. */
export default function OverlapWarning({
  rows, busy, onAccept, onCancel,
}: { rows: OverlapRow[]; busy?: boolean; onAccept: () => void; onCancel: () => void }) {
  return (
    <SlideOver
      open
      title="மாற்றப்படும் பதிவுகள் / Entries that will be replaced"
      description="இந்த நாட்காட்டி பதிவுகள் திருவிழா நாட்களில் உள்ளன. தொடர்ந்தால் அவை ஒதுக்கப்படும்; திருவிழாவை ரத்து செய்தால் திரும்பும். / These feast entries fall on festival days. Continuing sets them aside; cancelling the festival brings them back."
      onClose={onCancel}
    >
      <div className="space-y-4">
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.entry_id} className="rounded-lg border px-3 py-2 text-sm" style={{ borderColor: "color-mix(in srgb, var(--warning) 45%, transparent)", backgroundColor: "var(--warning-container)" }}>
              <div className="font-semibold">{r.title_ta}</div>
              <div className="text-xs text-on-surface-variant">{formatDate(r.date)}{r.end_date ? ` – ${formatDate(r.end_date)}` : ""}</div>
            </li>
          ))}
        </ul>
        <div className="flex gap-2 justify-end">
          <button type="button" onClick={onCancel} className="px-4 py-2.5 rounded-lg border bg-surface-container-lowest text-sm font-medium" style={{ borderColor: "var(--outline-variant)" }}>
            <Bi ta="வேண்டாம்" en="Go back" />
          </button>
          <button type="button" disabled={busy} onClick={onAccept} className="px-5 py-2.5 rounded-lg text-sm font-bold disabled:opacity-50" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
            {busy ? "…" : <Bi ta="மாற்றி தொடரவும்" en="Replace and continue" />}
          </button>
        </div>
      </div>
    </SlideOver>
  );
}
