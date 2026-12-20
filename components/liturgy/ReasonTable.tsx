"use client";

import { useState } from "react";
import { useIntentionReasons, useUpdateIntentionReason } from "@/hooks/useLiturgy";
import type { IntentionReason } from "@/src/types/liturgy";
import Bi from "./Bi";
import ReasonForm from "./ReasonForm";
import { ActiveToggleButton, EditButton, FormError } from "./shared";

export default function ReasonTable() {
  const { data, isLoading } = useIntentionReasons();
  const update = useUpdateIntentionReason();
  const [editing, setEditing] = useState<{ r: IntentionReason | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const rows = [...(data?.data ?? [])].sort((a, b) => a.sort_order - b.sort_order);

  async function toggle(r: IntentionReason) {
    setError(null);
    setTogglingId(r._id);
    try {
      const res = await update.mutateAsync({ id: r._id, payload: { is_active: !r.is_active } });
      if (!res.success) setError(res.message);
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <section className="bg-surface-container-lowest rounded-xl border" style={{ borderColor: "var(--outline-variant)" }}>
      <header className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: "var(--outline-variant)" }}>
        <h3 className="font-bold" style={{ color: "var(--primary)" }}><Bi ta="கருத்து வகைகள்" en="Reasons" /></h3>
        <button type="button" onClick={() => setEditing({ r: null })} className="px-3 py-1.5 rounded-lg text-xs font-bold" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
          <Bi ta="+ வகை சேர்" en="Add reason" />
        </button>
      </header>
      <div className="px-4 pt-3"><FormError message={error} /></div>
      {isLoading ? (
        <p className="px-4 py-3 text-sm text-on-surface-variant">ஏற்றுகிறது… / Loading…</p>
      ) : rows.length === 0 ? (
        <p className="px-4 py-3 text-sm text-on-surface-variant">கருத்து வகைகள் இல்லை / No reasons yet</p>
      ) : (
        <ul className="divide-y" style={{ borderColor: "var(--outline-variant)" }}>
          {rows.map((r) => (
            <li key={r._id} className={`flex flex-wrap items-center gap-3 px-4 py-3 ${r.is_active ? "" : "opacity-50"}`}>
              <span className="font-mono w-8 text-on-surface-variant">{r.sort_order}</span>
              <span className="flex-1 min-w-[10rem]"><Bi ta={r.name_ta} en={r.name_en} /></span>
              {!r.is_active && <span className="text-xs text-on-surface-variant">செயலற்றது / Inactive</span>}
              <EditButton onClick={() => setEditing({ r })} />
              <ActiveToggleButton active={r.is_active} busy={togglingId === r._id} onClick={() => toggle(r)} />
            </li>
          ))}
        </ul>
      )}
      <ReasonForm open={!!editing} reason={editing?.r ?? null} onClose={() => setEditing(null)} />
    </section>
  );
}
