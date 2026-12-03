"use client";

import { useState } from "react";
import PageShell from "@/components/ui/PageShell";
import EmptyState from "@/components/ui/EmptyState";
import Bi from "@/components/liturgy/Bi";
import AffectedBanner from "@/components/liturgy/AffectedBanner";
import MassDrawer, { type DrawerTarget } from "@/components/liturgy/MassDrawer";
import MonthCalendar, { isoDay } from "@/components/liturgy/MonthCalendar";
import OfficeBookingForm from "@/components/liturgy/OfficeBookingForm";
import { FormError } from "@/components/liturgy/shared";
import { useIntentionCalendar } from "@/hooks/useLiturgy";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import type { CalendarMass } from "@/src/types/liturgy";

export default function MassIntentionCalendarPage() {
  const { can } = useSession();
  const now = new Date();
  const [ym, setYm] = useState({ year: now.getFullYear(), month: now.getMonth() });
  const [drawer, setDrawer] = useState<DrawerTarget | null>(null);
  const [office, setOffice] = useState<CalendarMass | null>(null);

  const from = isoDay(ym.year, ym.month, 1);
  const to = isoDay(ym.year, ym.month, new Date(ym.year, ym.month + 1, 0).getDate());
  const allowed = can(P.liturgy.manage);
  const { data: res, isLoading } = useIntentionCalendar(allowed ? from : undefined, allowed ? to : undefined);
  const calendar = res?.data;

  if (!allowed) {
    return (
      <PageShell title="திருப்பலி கருத்துகள் / Mass intentions">
        <div className="bg-white rounded-xl border" style={{ borderColor: "#e2e8f0" }}>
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
    <PageShell title="திருப்பலி கருத்துகள் / Mass intentions" subtitle="Calendar of Masses with booked names">
      <div className="flex items-center gap-2 mb-4">
        <button type="button" onClick={() => step(-1)} aria-label="Previous month" className="px-3 py-2 rounded-lg border bg-white" style={{ borderColor: "#dce3e9" }}>
          <span className="material-symbols-outlined text-base align-middle">chevron_left</span>
        </button>
        <h2 className="font-bold min-w-[10rem] text-center" style={{ color: "#0D5C63" }}><Bi ta={monthTa} en={monthEn} /></h2>
        <button type="button" onClick={() => step(1)} aria-label="Next month" className="px-3 py-2 rounded-lg border bg-white" style={{ borderColor: "#dce3e9" }}>
          <span className="material-symbols-outlined text-base align-middle">chevron_right</span>
        </button>
        <button type="button" onClick={() => setYm({ year: now.getFullYear(), month: now.getMonth() })} className="px-3 py-2 rounded-lg border bg-white text-xs font-semibold" style={{ borderColor: "#dce3e9", color: "#0D5C63" }}>
          <Bi ta="இன்று" en="Today" />
        </button>
        {isLoading && <span className="text-sm text-slate-500">Loading…</span>}
      </div>

      {res && !res.success && <FormError message={res.message || "ஏற்ற இயலவில்லை / Could not load"} />}
      <AffectedBanner bookings={calendar?.affected ?? []} onOpenDay={(date) => setDrawer({ date, mass: null })} />
      <MonthCalendar
        year={ym.year}
        month={ym.month}
        calendar={calendar}
        onOpenMass={(m) => setDrawer({ date: m.date.slice(0, 10), mass: m })}
        onOpenDay={(date) => setDrawer({ date, mass: null })}
      />

      {drawer && (
        <MassDrawer
          target={drawer}
          affected={calendar?.affected ?? []}
          onClose={() => setDrawer(null)}
          onOffice={(m) => setOffice(m)}
        />
      )}
      {office && <OfficeBookingForm mass={office} onClose={() => setOffice(null)} />}
    </PageShell>
  );
}
