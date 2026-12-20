"use client";

import Bi from "@/components/liturgy/Bi";
import { formatIfDate } from "@/lib/utils";
import type { LetterPrint } from "@/types/office";

/** What the priest must read before the letter goes on paper. Text only. */
export default function LetterWarnings({ letter }: { letter: LetterPrint["letter"] }) {
  const pm = letter.prior_marriage;
  if (!letter.parents_missing && !pm) return null;
  return (
    <div className="rounded-lg border p-3 space-y-1 text-sm" style={{ borderColor: "color-mix(in srgb, var(--warning) 55%, transparent)", backgroundColor: "var(--warning-container)", color: "var(--on-warning-container)" }}>
      {letter.parents_missing && (
        <p><b><Bi ta="பெற்றோர் பெயர்கள் அச்சிடப்படவில்லை — பதிவில் இல்லை" en="Parents' names are not on the letter: the baptism record has none" /></b></p>
      )}
      {pm && (
        <p>
          <b><Bi ta="முந்தைய திருமணம் பதிவில் உள்ளது" en="A previous marriage is on record" /></b>
          <span className="block">{pm.note_ta} / {pm.note_en}{pm.date ? ` · ${formatIfDate(pm.date)}` : ""} ({pm.status})</span>
        </p>
      )}
    </div>
  );
}
