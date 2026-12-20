"use client";

import { useMemo, useState } from "react";
import PageShell from "@/components/ui/PageShell";
import EmptyState from "@/components/ui/EmptyState";
import Bi from "@/components/liturgy/Bi";
import { FormError } from "@/components/liturgy/shared";
import CalendarMonth, { isoDay, type DayContent } from "@/components/calendar/CalendarMonth";
import DayPanel from "@/components/calendar/DayPanel";
import EntryForm from "@/components/calendar/EntryForm";
import { daysBetween } from "@/components/calendar/categories";
import { useCalendarEntries, useCalendarMasses } from "@/hooks/useParishCalendar";
import { useIntentionCalendar } from "@/hooks/useLiturgy";
import { useGatheringMonth } from "@/hooks/useGatherings";
import { todayIST } from "@/lib/utils";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import type { CalendarEntry } from "@/src/types/calendar";

export default function ParishCalendarPage() {
  const { can } = useSession();
  // "Today" is the parish's day (Asia/Kolkata), not the browser's.
  const thisMonth = () => { const [y, m] = todayIST().split("-"); return { year: Number(y), month: Number(m) - 1 }; };
  const [ym, setYm] = useState(thisMonth);
  const [day, setDay] = useState<string | null>(null);
  const [form, setForm] = useState<{ entry: CalendarEntry | null; date: string } | null>(null);

  const allowed = can(P.calendar.read);
  const canManage = can(P.calendar.manage);
  const from = isoDay(ym.year, ym.month, 1);
  const to = isoDay(ym.year, ym.month, new Date(ym.year, ym.month + 1, 0).getDate());
  const period = from.slice(0, 7);

  const entriesQ = useCalendarEntries(from, to, allowed);
  // Every reader sees the Mass times; only mass_intention.manage sees the booking figures beside them.
  const canBookings = can(P.liturgy.manage);
  const canGatherings = can(P.gathering.read);
  const bookedQ = useIntentionCalendar(allowed && canBookings ? from : undefined, allowed && canBookings ? to : undefined);
  const timesQ = useCalendarMasses(from, to, allowed && !canBookings);
  const massQ = canBookings ? bookedQ : timesQ;
  const gatherQ = useGatheringMonth({ period }, allowed && canGatherings);

  const byDate = useMemo(() => {
    const map = new Map<string, DayContent>();
    const at = (d: string) => {
      let c = map.get(d);
      if (!c) { c = { entries: [], masses: [], gatherings: [] }; map.set(d, c); }
      return c;
    };
    // A multi-day entry comes once with date/end_date; it shows on every day of the month it covers.
    for (const e of entriesQ.data?.data ?? []) {
      for (const d of daysBetween(e.date, e.end_date)) if (d >= from && d <= to) at(d).entries.push(e);
    }
    for (const d of massQ.data?.data?.days ?? []) at(d.date.slice(0, 10)).masses.push(...d.masses);
    if (canGatherings) {
      for (const g of gatherQ.data?.data ?? []) {
        const d = (g.meeting_date ?? g.scheduled_date)?.slice(0, 10);
        if (d && g.status !== "cancelled") at(d).gatherings.push({ code: g.anbiyam.code, name: g.anbiyam.name_ta || g.anbiyam.name });
      }
    }
    for (const c of map.values()) c.entries.sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""));
    return map;
  }, [entriesQ.data, massQ.data, gatherQ.data, canGatherings, from, to]);

  if (!allowed) {
    return (
      <PageShell title="பங்கு நாட்காட்டி / Parish calendar">
        <div className="bg-surface-container-lowest rounded-xl border" style={{ borderColor: "var(--outline-variant)" }}>
          <EmptyState icon="lock" title="அனுமதி இல்லை / You do not have permission" description="இந்தப் பக்கத்தைப் பார்க்க அனுமதி இல்லை. / You are not allowed to view this page." />
        </div>
      </PageShell>
    );
  }

  const step = (delta: number) => {
    const d = new Date(ym.year, ym.month + delta, 1);
    setYm({ year: d.getFullYear(), month: d.getMonth() });
  };
  const when = new Date(ym.year, ym.month, 1);
  const monthTa = when.toLocaleDateString("ta-IN", { month: "long", year: "numeric" });
  const monthEn = when.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const loading = entriesQ.isLoading || massQ.isLoading || gatherQ.isLoading;
  const res = entriesQ.data;
  // The entry the panel edits comes from live data, so an edit made meanwhile shows.
  const openEntry = (e: CalendarEntry) => setForm({ entry: e, date: e.date });

  return (
    <PageShell title="பங்கு நாட்காட்டி / Parish calendar" subtitle="அறிவிப்புகள், திருப்பலிகள், அன்பியக் கூட்டங்கள் / Entries, Masses and Anbiyam gatherings">
      <div className="flex items-center gap-2 mb-4">
        <button type="button" onClick={() => step(-1)} aria-label="Previous month" className="px-3 py-2 rounded-lg border bg-surface-container-lowest" style={{ borderColor: "var(--outline-variant)" }}>
          <span className="material-symbols-outlined text-base align-middle">chevron_left</span>
        </button>
        <h2 className="font-bold min-w-[10rem] text-center" style={{ color: "var(--primary)" }}><Bi ta={monthTa} en={monthEn} /></h2>
        <button type="button" onClick={() => step(1)} aria-label="Next month" className="px-3 py-2 rounded-lg border bg-surface-container-lowest" style={{ borderColor: "var(--outline-variant)" }}>
          <span className="material-symbols-outlined text-base align-middle">chevron_right</span>
        </button>
        <button type="button" onClick={() => setYm(thisMonth())} className="px-3 py-2 rounded-lg border bg-surface-container-lowest text-xs font-semibold" style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}>
          <Bi ta="இன்று" en="Today" />
        </button>
        {canManage && (
          <button type="button" onClick={() => setForm({ entry: null, date: todayIST().startsWith(period) ? todayIST() : from })} className="ml-auto px-4 py-2 rounded-lg text-sm font-bold" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
            <Bi ta="புதிய பதிவு" en="Add entry" />
          </button>
        )}
        {loading && <span className="text-sm text-on-surface-variant">ஏற்றுகிறது… / Loading…</span>}
      </div>

      {res && !res.success && <FormError message={res.message || "ஏற்ற இயலவில்லை / Could not load"} />}
      <CalendarMonth year={ym.year} month={ym.month} byDate={byDate} onOpenDay={setDay} />

      {day && !form && (
        <DayPanel
          date={day}
          content={byDate.get(day)}
          canManage={canManage}
          canBookings={canBookings}
          onClose={() => setDay(null)}
          onAdd={() => setForm({ entry: null, date: day })}
          onEdit={openEntry}
        />
      )}
      {form && canManage && <EntryForm entry={form.entry} defaultDate={form.date} onClose={() => setForm(null)} />}
    </PageShell>
  );
}
