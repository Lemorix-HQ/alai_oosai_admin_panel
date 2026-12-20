"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import PageShell from "@/components/ui/PageShell";
import EmptyState from "@/components/ui/EmptyState";
import Bi from "@/components/liturgy/Bi";
import AffectedBanner from "@/components/liturgy/AffectedBanner";
import MassDrawer, { type MassRef } from "@/components/liturgy/MassDrawer";
import MonthCalendar, { isoDay } from "@/components/liturgy/MonthCalendar";
import { affectedByDate } from "@/components/liturgy/affected";
import OfficeBookingForm from "@/components/liturgy/OfficeBookingForm";
import { FormError } from "@/components/liturgy/shared";
import { useIntentionCalendar } from "@/hooks/useLiturgy";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import type { CalendarMass } from "@/src/types/liturgy";

export default function MassIntentionCalendarPage() {
  const { can } = useSession();
  const now = new Date();
  // ?date=yyyy-mm-dd (from the parish calendar's day panel) opens that day's month and its drawer.
  const asked = useSearchParams().get("date");
  const start = asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) ? asked : null;
  const [ym, setYm] = useState(() =>
    start ? { year: Number(start.slice(0, 4)), month: Number(start.slice(5, 7)) - 1 } : { year: now.getFullYear(), month: now.getMonth() });
  const [drawer, setDrawer] = useState<MassRef | null>(() => (start ? { date: start, slot_id: null, exception_id: null } : null));
  const [office, setOffice] = useState<MassRef | null>(null);

  const from = isoDay(ym.year, ym.month, 1);
  const to = isoDay(ym.year, ym.month, new Date(ym.year, ym.month + 1, 0).getDate());
  const allowed = can(P.liturgy.manage);
  const { data: res, isLoading } = useIntentionCalendar(allowed ? from : undefined, allowed ? to : undefined);
  const calendar = res?.data;
  const affected = affectedByDate(calendar, from, to);
  // The drawer keeps only a key; the Mass itself is read from live data so counts never go stale.
  const liveMass = (r: MassRef | null): CalendarMass | null =>
    r && (r.slot_id || r.exception_id)
      ? (calendar?.days.find((d) => d.date.slice(0, 10) === r.date)?.masses.find((m) => (r.slot_id ? m.slot_id === r.slot_id : m.exception_id === r.exception_id)) ?? null)
      : null;
  const drawerMass = liveMass(drawer);
  const officeMass = liveMass(office);
  const refOf = (m: CalendarMass): MassRef => ({ date: m.date.slice(0, 10), slot_id: m.slot_id, exception_id: m.slot_id ? null : m.exception_id });

  if (!allowed) {
    return (
      <PageShell title="திருப்பலி கருத்துகள் / Mass intentions">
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

  return (
    <PageShell title="திருப்பலி கருத்துகள் / Mass intentions" subtitle="திருப்பலி பதிவுகள்: ஒவ்வொரு திருப்பலியும் பதிவான பெயர்களும் / Mass bookings: each Mass with its booked names">
      <div className="flex items-center gap-2 mb-4">
        <button type="button" onClick={() => step(-1)} aria-label="Previous month" className="px-3 py-2 rounded-lg border bg-surface-container-lowest" style={{ borderColor: "var(--outline-variant)" }}>
          <span className="material-symbols-outlined text-base align-middle">chevron_left</span>
        </button>
        <h2 className="font-bold min-w-[10rem] text-center" style={{ color: "var(--primary)" }}><Bi ta={monthTa} en={monthEn} /></h2>
        <button type="button" onClick={() => step(1)} aria-label="Next month" className="px-3 py-2 rounded-lg border bg-surface-container-lowest" style={{ borderColor: "var(--outline-variant)" }}>
          <span className="material-symbols-outlined text-base align-middle">chevron_right</span>
        </button>
        <button type="button" onClick={() => setYm({ year: now.getFullYear(), month: now.getMonth() })} className="px-3 py-2 rounded-lg border bg-surface-container-lowest text-xs font-semibold" style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}>
          <Bi ta="இன்று" en="Today" />
        </button>
        {isLoading && <span className="text-sm text-on-surface-variant">ஏற்றுகிறது… / Loading…</span>}
      </div>

      {res && !res.success && <FormError message={res.message || "ஏற்ற இயலவில்லை / Could not load"} />}
      <AffectedBanner byDate={affected} onOpenDay={(date) => setDrawer({ date, slot_id: null, exception_id: null })} />
      <MonthCalendar
        year={ym.year}
        month={ym.month}
        calendar={calendar}
        affected={affected}
        onOpenMass={(m) => setDrawer(refOf(m))}
        onOpenDay={(date) => setDrawer({ date, slot_id: null, exception_id: null })}
      />

      {/* A Mass that disappears from the calendar (cancelled meanwhile) closes its drawer. */}
      {drawer && (!(drawer.slot_id || drawer.exception_id) || drawerMass) && (
        <MassDrawer
          date={drawer.date}
          mass={drawerMass}
          affected={affected.get(drawer.date) ?? []}
          onClose={() => setDrawer(null)}
          onOffice={(m) => setOffice(refOf(m))}
        />
      )}
      {office && officeMass && <OfficeBookingForm mass={officeMass} onClose={() => setOffice(null)} />}
    </PageShell>
  );
}
