"use client";

import { useState } from "react";
import { useMassSlots, useSlotExceptions, useUpdateSlotException } from "@/hooks/useLiturgy";
import { formatDate } from "@/lib/utils";
import type { MassSlotException } from "@/src/types/liturgy";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Bi from "./Bi";
import ExceptionForm from "./ExceptionForm";
import { EditButton, FormError, WEEKDAYS_TA } from "./shared";

/** Extra and cancelled Masses on specific dates, newest first. */
export default function ExceptionList() {
  const { data, isLoading } = useSlotExceptions();
  const { data: slotsRes } = useMassSlots();
  const [editing, setEditing] = useState<{ ex: MassSlotException | null } | null>(null);
  const update = useUpdateSlotException();
  const [error, setError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  async function setActive(x: MassSlotException, active: boolean) {
    setError(null);
    setTogglingId(x._id);
    try {
      let res = await update.mutateAsync({ id: x._id, payload: { is_active: active } });
      // Retiring an extra Mass that has intentions booked: the server asks first.
      if (!res.success && /intentions are booked/i.test(res.message ?? "") && window.confirm(res.message)) {
        res = await update.mutateAsync({ id: x._id, payload: { is_active: active, confirm: true } });
      }
      if (!res.success) setError(res.message || "மாற்ற இயலவில்லை / Could not change");
    } finally {
      setTogglingId(null);
    }
  }
  const rows = [...(data?.data ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  const slotById = new Map((slotsRes?.data ?? []).map((s) => [s._id, s]));

  return (
    <section className="bg-white rounded-xl border" style={{ borderColor: "#e2e8f0" }}>
      <header className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: "#e2e8f0" }}>
        <h3 className="font-bold" style={{ color: "#0D5C63" }}><Bi ta="தேதி விதிவிலக்குகள்" en="Date exceptions — extra or cancelled Masses" /></h3>
        <button type="button" onClick={() => setEditing({ ex: null })} className="px-3 py-1.5 rounded-lg text-xs font-bold" style={{ backgroundColor: "#F59E0B", color: "#0D5C63" }}>
          <Bi ta="+ விதிவிலக்கு சேர்" en="Add exception" />
        </button>
      </header>
      <FormError message={error} />
      {isLoading ? (
        <p className="px-4 py-3 text-sm text-slate-500">ஏற்றுகிறது… / Loading…</p>
      ) : rows.length === 0 ? (
        <p className="px-4 py-3 text-sm text-slate-500">விதிவிலக்குகள் இல்லை / No exceptions</p>
      ) : (
        <ul className="divide-y" style={{ borderColor: "#f1f5f9" }}>
          {rows.map((x) => {
            const slot = x.slot_id ? slotById.get(x.slot_id) : undefined;
            const day = x.date.slice(0, 10);
            return (
              <li key={x._id} className={`flex flex-wrap items-center gap-3 px-4 py-3 ${x.is_active === false ? "opacity-50" : ""}`}>
                <span className="font-mono w-24">{formatDate(day)}</span>
                <span
                  className="px-2.5 py-1 rounded-full text-xs font-bold"
                  style={x.kind === "extra" ? { backgroundColor: "#d1fae5", color: "#065f46" } : { backgroundColor: "#fee2e2", color: "#991b1b" }}
                >
                  {x.kind === "extra" ? "கூடுதல் / Extra" : "ரத்து / Cancelled"}
                </span>
                <span className="flex-1 min-w-[10rem]">
                  {x.kind === "extra" ? (
                    <Bi ta={`${x.time ?? ""} · ${x.name_ta ?? ""}`} en={x.name_en} />
                  ) : slot ? (
                    <Bi ta={`${WEEKDAYS_TA[slot.weekday]} ${slot.time} · ${slot.name_ta}`} en={slot.name_en} />
                  ) : "—"}
                  {x.note_ta ? <span className="block text-xs text-slate-500">{x.note_ta}</span> : null}
                </span>
                {x.is_active === false && <span className="text-xs text-slate-500">நீக்கப்பட்டது / Undone</span>}
                <EditButton onClick={() => setEditing({ ex: x })} />
                {x.is_active === false ? (
                  <button type="button" disabled={togglingId === x._id} onClick={() => setActive(x, true)} className="px-3 py-1.5 rounded-lg border text-xs font-semibold disabled:opacity-50" style={{ borderColor: "#dce3e9", color: "#596065" }}>
                    <Bi ta="மீண்டும் செயல்படுத்து" en="Restore" />
                  </button>
                ) : (
                  <ConfirmDialog
                    title="இந்த மாற்றத்தை நீக்கவா? / Undo this change?"
                    message="இந்த விதிவிலக்கு நாட்காட்டியில் இனி இருக்காது. / This exception will no longer apply on the calendar."
                    confirmLabel="நீக்கு / Undo"
                    onConfirm={() => setActive(x, false)}
                    trigger={
                      <button type="button" disabled={togglingId === x._id} className="px-3 py-1.5 rounded-lg border text-xs font-semibold disabled:opacity-50" style={{ borderColor: "#dce3e9", color: "#596065" }}>
                        <Bi ta="நீக்கு" en="Undo" />
                      </button>
                    }
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
      <ExceptionForm open={!!editing} exception={editing?.ex ?? null} onClose={() => setEditing(null)} />
    </section>
  );
}
