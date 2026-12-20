"use client";

import Bi from "@/components/liturgy/Bi";
import { TamilTextArea } from "@/components/ui/Field";
import type { SheetSectionData } from "@/src/types/calendar";

const iconBtn = "px-2 py-1 rounded border text-xs font-semibold disabled:opacity-40";

/** One section of the sheet: its lines as textareas, with move, remove and add. Read-only when `disabled`. */
export default function SheetSection({
  section, disabled, onChange,
}: { section: SheetSectionData; disabled: boolean; onChange: (next: SheetSectionData) => void }) {
  const lines = section.lines;
  const set = (next: typeof lines) => onChange({ ...section, lines: next });
  const move = (i: number, by: -1 | 1) => {
    const next = [...lines];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    set(next);
  };
  return (
    <section className="bg-surface-container-lowest rounded-xl border p-4 space-y-3" style={{ borderColor: "var(--outline-variant)" }}>
      <h3 className="font-bold text-base" style={{ color: "var(--primary)" }}>{section.title_ta}</h3>
      <ol className="space-y-2">
        {lines.map((l, i) => (
          <li key={i} className="flex gap-2 items-start">
            <span className="pt-2 text-xs text-outline w-5 text-right">{i + 1}</span>
            <TamilTextArea
              value={l.text_ta}
              disabled={disabled}
              rows={2}
              aria-label={`${section.title_ta} ${i + 1}`}
              onChange={(e) => set(lines.map((x, j) => (j === i ? { ...x, text_ta: e.target.value } : x)))}
              className="flex-1 px-3 py-2 rounded-lg border text-sm"
              style={{ borderColor: "var(--outline-variant)" }}
            />
            {!disabled && (
              <div className="flex flex-col gap-1">
                <button type="button" className={iconBtn} disabled={i === 0} onClick={() => move(i, -1)} aria-label="மேலே / Move up">↑</button>
                <button type="button" className={iconBtn} disabled={i === lines.length - 1} onClick={() => move(i, 1)} aria-label="கீழே / Move down">↓</button>
                <button type="button" className={iconBtn} style={{ color: "var(--error)", borderColor: "color-mix(in srgb, var(--error) 40%, transparent)" }} onClick={() => set(lines.filter((_, j) => j !== i))} aria-label="நீக்கு / Remove">✕</button>
              </div>
            )}
          </li>
        ))}
      </ol>
      {!disabled && (
        <button type="button" onClick={() => set([...lines, { text_ta: "" }])} className="px-3 py-1.5 rounded-lg border text-xs font-semibold" style={{ borderColor: "var(--outline-variant)" }}>
          <Bi ta="+ வரி சேர்" en="Add a line" />
        </button>
      )}
    </section>
  );
}
