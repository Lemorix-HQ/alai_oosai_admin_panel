"use client";

import { useState } from "react";
import { useMassSlots, useUpdateMassSlot } from "@/hooks/useLiturgy";
import type { MassSlot } from "@/src/types/liturgy";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Bi from "./Bi";
import SlotForm from "./SlotForm";
import { ActiveToggleButton, EditButton, FormError, WEEKDAYS_EN, WEEKDAYS_TA, monthlyRuleLabel } from "./shared";

/** Weekly Masses grouped by weekday. Inactive Masses stay listed (greyed) so they can be turned back on. */
export default function SlotTable() {
  const { data, isLoading } = useMassSlots();
  const update = useUpdateMassSlot();
  const [editing, setEditing] = useState<{ slot: MassSlot | null; weekday: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const slots = data?.data ?? [];

  async function toggle(s: MassSlot) {
    setError(null);
    setTogglingId(s._id);
    try {
      const res = await update.mutateAsync({ id: s._id, payload: { is_active: !s.is_active } });
      if (!res.success) setError(res.message);
    } finally {
      setTogglingId(null);
    }
  }

  if (isLoading) return <p className="text-sm text-on-surface-variant">ஏற்றுகிறது… / Loading…</p>;

  return (
    <div className="space-y-4">
      <FormError message={error} />
      {WEEKDAYS_TA.map((day, wd) => {
        const rows = slots.filter((s) => s.weekday === wd).sort((a, b) => a.time.localeCompare(b.time));
        return (
          <section key={day} className="bg-surface-container-lowest rounded-xl border" style={{ borderColor: "var(--outline-variant)" }}>
            <header className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: "var(--outline-variant)" }}>
              <h3 className="font-bold" style={{ color: "var(--primary)" }}><Bi ta={day} en={WEEKDAYS_EN[wd]} /></h3>
              <button type="button" onClick={() => setEditing({ slot: null, weekday: wd })} className="px-3 py-1.5 rounded-lg text-xs font-bold" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
                <Bi ta="+ திருப்பலி சேர்" en="Add Mass" />
              </button>
            </header>
            {rows.length === 0 ? (
              <p className="px-4 py-3 text-sm text-on-surface-variant">திருப்பலி இல்லை / No Mass</p>
            ) : (
              <ul className="divide-y" style={{ borderColor: "var(--outline-variant)" }}>
                {rows.map((s) => (
                  <li key={s._id} className={`flex flex-wrap items-center gap-3 px-4 py-3 ${s.is_active ? "" : "opacity-50"}`}>
                    <span className="font-mono font-bold w-14">{s.time}</span>
                    <span className="flex-1 min-w-[10rem]"><Bi ta={s.name_ta} en={s.name_en} /></span>
                    <span className="text-xs text-on-surface-variant">
                      {s.recurrence === "monthly" ? `${monthlyRuleLabel(s.week_of_month, s.weekday)} · ` : ""}
                      {s.row_type === "service" ? "வழிபாடு / Service · " : ""}
                      {s.accepts_intentions ? "கருத்துகள் ஏற்கும் / Accepts intentions" : "கருத்து இல்லை / No intentions"}
                      {s.max_names != null ? ` · max ${s.max_names}` : ""}
                      {s.is_active ? "" : " · செயலற்றது / Inactive"}
                    </span>
                    <EditButton onClick={() => setEditing({ slot: s, weekday: wd })} />
                    {s.is_active ? (
                      <ConfirmDialog
                        title="இந்தத் திருப்பலியை நிறுத்தவா? / Stop this Mass?"
                        message="எதிர்காலப் பதிவுகள் பாதிக்கப்படும். / Future bookings will be affected."
                        confirmLabel="நிறுத்து / Stop"
                        onConfirm={() => toggle(s)}
                        trigger={<ActiveToggleButton active busy={togglingId === s._id} onClick={() => {}} />}
                      />
                    ) : (
                      <ActiveToggleButton active={false} busy={togglingId === s._id} onClick={() => toggle(s)} />
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
      <SlotForm open={!!editing} slot={editing?.slot ?? null} defaultWeekday={editing?.weekday} onClose={() => setEditing(null)} />
    </div>
  );
}
