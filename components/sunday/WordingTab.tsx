"use client";

import { useState } from "react";
import Bi from "@/components/liturgy/Bi";
import { FormError } from "@/components/liturgy/shared";
import { useUpdateWording, useWordingList } from "@/hooks/useSundayPack";
import type { WordingLine } from "@/src/types/sunday";

const GROUPS: { key: WordingLine["group"]; ta: string; en: string }[] = [
  { key: "sunday", ta: "ஞாயிறுகளின் பெயர்கள்", en: "Sunday names" },
  { key: "title", ta: "நாளின் தலைப்புகள்", en: "Day titles" },
  { key: "schedule", ta: "திருப்பலி அட்டவணை", en: "Mass schedule" },
  { key: "banns", ta: "திருமண அறிக்கைகள்", en: "Banns" },
  { key: "announcements", ta: "அறிவிப்புகள்", en: "Announcements" },
  { key: "intentions", ta: "இறந்தோர் நினைவு", en: "Death remembrance" },
  { key: "time", ta: "நேரச் சொற்கள்", en: "Times of day" },
];

/**
 * Every fixed Tamil line the Sunday documents print, for the priest to reword.
 * A line keeps its {placeholders}; Reset returns it to the default.
 */
export default function WordingTab() {
  const lines = useWordingList().data?.data ?? [];
  const [open, setOpen] = useState<WordingLine["group"] | null>("sunday");
  return (
    <div className="space-y-3">
      <p className="text-sm text-on-surface-variant">
        {"{n}, {name}, {church}"} போன்ற இடக்குறிகளை மாற்றாமல் வைக்கவும் — ஆவணங்கள் அவற்றை நிரப்பும். / Keep placeholders such as {"{n}"}, {"{name}"}, {"{church}"} — the documents fill them in.
      </p>
      {GROUPS.map((g) => {
        const rows = lines.filter((l) => l.group === g.key);
        const changed = rows.filter((l) => l.value_ta).length;
        return (
          <section key={g.key} className="bg-surface-container-lowest rounded-xl border" style={{ borderColor: "var(--outline-variant)" }}>
            <button type="button" onClick={() => setOpen(open === g.key ? null : g.key)} className="w-full flex justify-between items-center px-4 py-3 text-left">
              <span className="font-bold" style={{ color: "var(--primary)" }}><Bi ta={g.ta} en={g.en} /></span>
              <span className="text-xs text-on-surface-variant">{rows.length} · {changed ? `${changed} மாற்றப்பட்டது / changed` : "இயல்புநிலை / defaults"} {open === g.key ? "▴" : "▾"}</span>
            </button>
            {open === g.key && (
              <ul className="divide-y border-t" style={{ borderColor: "var(--outline-variant)" }}>
                {rows.map((l) => <Line key={`${l.key}:${l.value_ta ?? ""}`} line={l} />)}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

function Line({ line }: { line: WordingLine }) {
  const save = useUpdateWording();
  const [text, setText] = useState(line.value_ta ?? line.default_ta);
  const [error, setError] = useState<string | null>(null);
  const dirty = text.trim() !== (line.value_ta ?? line.default_ta);

  async function submit(value: string | null) {
    setError(null);
    const res = await save.mutateAsync({ [line.key]: value });
    if (!res.success) setError(res.message || "சேமிக்க இயலவில்லை / Could not save");
  }

  return (
    <li className="px-4 py-3 space-y-1">
      <p className="text-xs text-on-surface-variant">{line.label_en}{line.value_ta ? "" : " · இயல்புநிலை / default"}</p>
      <div className="flex flex-wrap gap-2 items-start">
        <textarea
          className="flex-1 min-w-[16rem] border rounded-md px-2 py-1 text-sm"
          style={{ borderColor: "var(--outline-variant)" }}
          rows={text.length > 70 ? 3 : 1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label={line.label_en}
        />
        <button type="button" disabled={!dirty || save.isPending} onClick={() => submit(text.trim() === line.default_ta ? null : text.trim())} className="px-3 py-1.5 rounded-md text-xs font-bold disabled:opacity-40" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
          <Bi ta="சேமி" en="Save" />
        </button>
        {line.value_ta && (
          <button type="button" disabled={save.isPending} onClick={() => submit(null)} className="px-3 py-1.5 rounded-md text-xs font-bold border" style={{ borderColor: "var(--outline-variant)" }}>
            <Bi ta="இயல்புநிலை" en="Reset" />
          </button>
        )}
      </div>
      {line.value_ta && <p className="text-[11px] text-outline">இயல்புநிலை / Default: {line.default_ta}</p>}
      <FormError message={error} />
    </li>
  );
}
