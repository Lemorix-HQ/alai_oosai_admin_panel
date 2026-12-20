"use client";

import { useState } from "react";
import Bi from "@/components/liturgy/Bi";
import { formatDate, formatDateTimeIST } from "@/lib/utils";
import { useWeekHistory } from "@/hooks/useSundayPack";
import type { HistoryEntry } from "@/src/types/sunday";

const DOC_TA: Record<string, string> = { schedule: "திருப்பலி அட்டவணை", banns: "திருமண அறிக்கைகள்", intentions: "இறந்தோர் நினைவு", announcements: "அறிவிப்புகள்" };

const v = (x: unknown) => (x == null || x === "" ? "—" : String(x));

/** One history line in plain words, Tamil first. */
function describe(h: HistoryEntry): { ta: string; en: string; change?: string } {
  const b = h.before as Record<string, string | null>;
  const a = h.after as Record<string, string | null>;
  const row = a.label ?? b.label ?? a.text ?? b.text ?? "";
  switch (h.action) {
    case "schedule.row_edit": {
      const parts: string[] = [];
      if ("leader" in a) parts.push(`${v(b.leader)} → ${v(a.leader)}`);
      if ("text" in a) parts.push(`"${v(b.text)}" → "${v(a.text)}"`);
      return { ta: `வரி மாற்றம்: ${row}`, en: "Row changed", change: parts.join(" · ") };
    }
    case "schedule.title": return { ta: "நாளின் தலைப்பு மாற்றம்", en: "Day title changed", change: `${v(b.title_ta)} → ${v(a.title_ta)}` };
    case "schedule.row_add": return { ta: `வரி சேர்க்கப்பட்டது: ${v(a.text)}`, en: "Row added" };
    case "schedule.row_delete": return { ta: `வரி நீக்கப்பட்டது: ${v(b.text)}`, en: "Row removed" };
    case "schedule.row_hide": return { ta: `வரி மறைக்கப்பட்டது: ${v(b.label)}`, en: "Row hidden" };
    case "schedule.day_replace": return { ta: "நாளின் மாற்றங்கள் மாற்றியமைக்கப்பட்டன", en: "Day's edits replaced" };
    case "schedule.mass_move": return { ta: `திருப்பலி மாற்றப்பட்டது: ${v(a.name)}`, en: "Mass moved", change: `${v(b.time)} → ${v(a.time)}${a.moved ? ` · ${a.moved} கருத்துகள் / intentions moved` : ""}` };
    case "schedule.mass_cancel": return { ta: `திருப்பலி ரத்து: ${v(b.name)} ${v(b.time)}`, en: "Mass cancelled" };
    case "schedule.mass_add": return { ta: `கூடுதல் திருப்பலி: ${v(a.name)} ${v(a.time)}`, en: "Extra Mass added" };
    case "schedule.mass_remove": return { ta: `கூடுதல் திருப்பலி நீக்கம்: ${v(b.name)} ${v(b.time)}`, en: "Extra Mass removed" };
    case "schedule.doc_final": return { ta: `${DOC_TA[a.doc ?? ""] ?? a.doc} இறுதி செய்யப்பட்டது`, en: "Finalised" };
    case "schedule.doc_reopen": return { ta: `${DOC_TA[a.doc ?? ""] ?? a.doc} மீண்டும் திறக்கப்பட்டது`, en: "Reopened" };
    case "schedule.doc_publish": return { ta: `${DOC_TA[a.doc ?? ""] ?? a.doc} செயலியில் வெளியிடப்பட்டது`, en: "Published to the app" };
    case "schedule.doc_republish": return { ta: `${DOC_TA[a.doc ?? ""] ?? a.doc} செயலியில் புதுப்பிக்கப்பட்டது`, en: "Updated in the app" };
    default: return { ta: h.action, en: "" };
  }
}

/** The week's edit history: who changed what, when, and the old and new values. */
export default function WeekHistory({ sunday }: { sunday: string }) {
  const [open, setOpen] = useState(false);
  const q = useWeekHistory(sunday, open);
  const rows = q.data?.success ? q.data.data ?? [] : [];
  return (
    <section className="no-print bg-surface-container-lowest rounded-xl border mt-6" style={{ borderColor: "var(--outline-variant)" }}>
      <button type="button" onClick={() => setOpen((o) => !o)} className="w-full flex justify-between items-center px-4 py-3 text-left">
        <span className="font-bold" style={{ color: "var(--primary)" }}><Bi ta="மாற்ற வரலாறு" en="Edit history" /></span>
        <span className="text-xs text-on-surface-variant">{open ? "▴" : "▾"}</span>
      </button>
      {open && (
        <ul className="divide-y border-t text-sm" style={{ borderColor: "var(--outline-variant)" }}>
          {q.isLoading && <li className="px-4 py-3 text-on-surface-variant">ஏற்றுகிறது… / Loading…</li>}
          {!q.isLoading && rows.length === 0 && <li className="px-4 py-3 text-on-surface-variant">மாற்றங்கள் இல்லை / No changes yet</li>}
          {rows.map((h, i) => {
            const d = describe(h);
            return (
              <li key={i} className="px-4 py-2.5 flex flex-wrap gap-x-4 gap-y-1">
                <span className="w-40 text-xs text-on-surface-variant">{formatDateTimeIST(h.at)}<br />{h.actor ?? "—"}</span>
                <span className="w-24 text-xs font-semibold">{h.date ? formatDate(h.date) : ""}</span>
                <span className="flex-1 min-w-[14rem]">
                  {d.ta} <span className="text-[11px] text-on-surface-variant">/ {d.en}</span>
                  {d.change && <span className="block text-xs text-on-surface-variant">{d.change}</span>}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
