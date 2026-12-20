"use client";

import { useState } from "react";
import SlideOver from "@/components/ui/SlideOver";
import Link from "next/link";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { formatDate } from "@/lib/utils";
import { useDeleteCalendarEntry } from "@/hooks/useParishCalendar";
import { useSubstations } from "@/hooks/useStructure";
import type { CalendarEntry } from "@/src/types/calendar";
import Bi from "@/components/liturgy/Bi";
import { EditButton, FormError } from "@/components/liturgy/shared";
import { hasBookings, type DayContent } from "./CalendarMonth";
import { categoryOf, readingLabel } from "./categories";

/** Everything on one day: entries (editable with calendar.manage), Masses with intention counts, Anbiyam gatherings. */
export default function DayPanel({
  date, content, canManage, canBookings = false, onClose, onAdd, onEdit,
}: {
  date: string;
  content: DayContent | undefined;
  canManage: boolean;
  /** mass_intention.manage: links each Mass to its bookings. */
  canBookings?: boolean;
  onClose: () => void;
  onAdd: () => void;
  onEdit: (e: CalendarEntry) => void;
}) {
  const del = useDeleteCalendarEntry();
  const { data: subRes } = useSubstations();
  const subs = subRes?.data ?? [];
  const placeOf = (id?: string | null) => {
    if (!id) return "பங்குக் கோயில் / Main church";
    const s = subs.find((x) => x._id === id);
    if (s) return s.name_ta || s.name;
    return subRes?.success ? "நீக்கப்பட்ட இடம் / retired place" : "…";
  };
  const [error, setError] = useState<string | null>(null);
  const entries = content?.entries ?? [];
  const masses = [...(content?.masses ?? [])].sort((a, b) => a.time.localeCompare(b.time));
  const gatherings = content?.gatherings ?? [];

  async function remove(id: string) {
    setError(null);
    const r = await del.mutateAsync(id);
    if (!r.success) setError(r.message || "நீக்க இயலவில்லை / Could not delete");
  }

  const heading = "text-xs font-bold tracking-wider mb-2";
  return (
    <SlideOver open title={formatDate(date)} onClose={onClose}>
      <div className="space-y-5">
        {canManage && (
          <button type="button" onClick={onAdd} className="px-4 py-2.5 rounded-lg text-sm font-bold" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
            <Bi ta="புதிய பதிவு" en="Add entry" />
          </button>
        )}
        <FormError message={error} />

        <section>
          <h3 className={heading} style={{ color: "var(--on-surface-variant)" }}><Bi ta="பதிவுகள்" en="Entries" /></h3>
          {entries.length === 0 ? <p className="text-sm text-on-surface-variant">இல்லை / None</p> : (
            <ul className="space-y-2">
              {entries.map((e) => {
                const cat = categoryOf(e.category);
                return (
                  <li key={`${e._id}-${e.date}`} className="rounded-lg border p-3 space-y-1" style={{ borderColor: "var(--outline-variant)" }}>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold" style={{ backgroundColor: cat.bg, color: cat.fg }}>{cat.ta}</span>
                      {e.banns_reading && <span className="text-[11px] text-on-surface-variant">{readingLabel(e.banns_reading, e.banns_total).ta} / {readingLabel(e.banns_reading, e.banns_total).en}</span>}
                      {e.time && <span className="font-mono text-xs">{e.time}</span>}
                    </div>
                    <p className="font-semibold text-sm">{e.title_ta}</p>
                    {e.title_en && <p className="text-xs text-on-surface-variant">{e.title_en}</p>}
                    <p className="text-xs text-on-surface-variant">இடம் / Place: {placeOf(e.substation_id)}</p>
                    {e.end_date && <p className="text-xs text-on-surface-variant">{formatDate(e.date)} – {formatDate(e.end_date)}</p>}
                    {e.banns?.wedding_date && <p className="text-xs text-on-surface-variant">திருமண நாள் / Wedding: {formatDate(e.banns.wedding_date)}</p>}
                    {e.details_ta && <p className="text-xs whitespace-pre-line">{e.details_ta}</p>}
                    <p className="text-[11px] text-on-surface-variant">
                      {e.announce_on_sunday ? "ஞாயிறு அறிவிப்பு / Sunday sheet" : "அறிவிப்பில் இல்லை / Not on sheet"} · {e.show_in_app ? "செயலியில் / In app" : "செயலியில் இல்லை / Not in app"}
                    </p>
                    {e.festival_id && (
                      <p className="text-xs font-semibold pt-1" style={{ color: "var(--primary)" }}>
                        <span className="material-symbols-outlined text-[14px] align-middle">celebration</span>{" "}
                        திருவிழா — <Link href="/festivals" className="underline">திருவிழாக்கள் பக்கத்தில் திருத்தவும் / Edit in Festivals</Link>
                      </p>
                    )}
                    {canManage && !e.festival_id && (
                      <div className="flex gap-2 pt-1">
                        <EditButton onClick={() => onEdit(e)} />
                        <ConfirmDialog
                          trigger={<button type="button" className="px-3 py-1.5 rounded-lg border text-xs font-semibold" style={{ borderColor: "color-mix(in srgb, var(--error) 40%, transparent)", color: "var(--error)" }}><Bi ta="நீக்கு" en="Delete" /></button>}
                          title="பதிவை நீக்கவா? / Delete this entry?"
                          message={e.category === "banns" ? "எல்லா அறிவிப்புகளும் நீங்கும். / All of its readings will be removed." : e.title_ta}
                          confirmLabel="நீக்கு / Delete"
                          cancelLabel="ரத்து / Cancel"
                          onConfirm={() => remove(e._id)}
                        />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {masses.length > 0 && (
          <section>
            <h3 className={heading} style={{ color: "var(--on-surface-variant)" }}><Bi ta="திருப்பலிகள்" en="Masses" /></h3>
            <ul className="space-y-1 text-sm">
              {masses.map((m) => (
                <li key={`${m.slot_id ?? m.exception_id}`}>
                  <span className="font-mono font-bold">{m.time}</span> {m.name_ta}
                  {hasBookings(m) && (
                    <span className="text-on-surface-variant"> · {m.booked_names}{m.max_names != null ? ` / ${m.max_names}` : ""} பெயர்கள் / names</span>
                  )}
                </li>
              ))}
            </ul>
            {canBookings && (
              <Link href={`/mass-intentions?date=${date}`} className="inline-block mt-2 text-xs font-semibold underline" style={{ color: "var(--primary)" }}>
                <Bi ta="திருப்பலி பதிவுகளில் திற" en="Open in Mass bookings" />
              </Link>
            )}
          </section>
        )}

        {gatherings.length > 0 && (
          <section>
            <h3 className={heading} style={{ color: "var(--on-surface-variant)" }}><Bi ta="அன்பியக் கூட்டங்கள்" en="Anbiyam gatherings" /></h3>
            <ul className="space-y-1 text-sm">
              {gatherings.map((g) => <li key={g.code}><span className="font-mono font-bold">{g.code}</span> {g.name}</li>)}
            </ul>
          </section>
        )}
      </div>
    </SlideOver>
  );
}
