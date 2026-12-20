"use client";

import { useState } from "react";
import { useIntentionReasons, useIntentionTemplates, useUpdateIntentionTemplate } from "@/hooks/useLiturgy";
import { formatPaise } from "@/lib/utils";
import type { IntentionTemplate } from "@/src/types/liturgy";
import Bi from "./Bi";
import TemplateForm from "./TemplateForm";
import { ActiveToggleButton, EditButton, FormError } from "./shared";

export default function TemplateTable() {
  const { data, isLoading } = useIntentionTemplates();
  const { data: reasonsRes } = useIntentionReasons();
  const update = useUpdateIntentionTemplate();
  const [editing, setEditing] = useState<{ t: IntentionTemplate | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const rows = data?.data ?? [];
  const reasonName = new Map((reasonsRes?.data ?? []).map((r) => [r._id, r.name_ta]));

  async function toggle(t: IntentionTemplate) {
    setError(null);
    setTogglingId(t._id);
    try {
      const res = await update.mutateAsync({ id: t._id, payload: { is_active: !t.is_active } });
      if (!res.success) setError(res.message);
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <section className="bg-surface-container-lowest rounded-xl border" style={{ borderColor: "var(--outline-variant)" }}>
      <header className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: "var(--outline-variant)" }}>
        <h3 className="font-bold" style={{ color: "var(--primary)" }}><Bi ta="கட்டண வார்ப்புருக்கள்" en="Templates" /></h3>
        <button type="button" onClick={() => setEditing({ t: null })} className="px-3 py-1.5 rounded-lg text-xs font-bold" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
          <Bi ta="+ வார்ப்புரு சேர்" en="Add template" />
        </button>
      </header>
      <div className="px-4 pt-3"><FormError message={error} /></div>
      {isLoading ? (
        <p className="px-4 py-3 text-sm text-on-surface-variant">ஏற்றுகிறது… / Loading…</p>
      ) : rows.length === 0 ? (
        <p className="px-4 py-3 text-sm text-on-surface-variant">வார்ப்புருக்கள் இல்லை / No templates yet</p>
      ) : (
        <ul className="divide-y" style={{ borderColor: "var(--outline-variant)" }}>
          {rows.map((t) => (
            <li key={t._id} className={`flex flex-wrap items-center gap-3 px-4 py-3 ${t.is_active ? "" : "opacity-50"}`}>
              <span className="flex-1 min-w-[12rem]">
                <Bi ta={t.name_ta} en={t.name_en} />
                <span className="block text-xs text-on-surface-variant">
                  {t.names_per_set} பெயர்கள்/names · {formatPaise(t.price_per_set)} · max {t.max_sets} · {t.masses_count} திருப்பலி/Masses · cut-off {t.cutoff_hours}h
                </span>
                <span className="block text-xs text-on-surface-variant">
                  {t.reason_ids.length === 0
                    ? <span style={{ color: "var(--on-warning-container)" }}>கருத்து வகை இல்லை / No reasons — cannot be booked</span>
                    : t.reason_ids.map((id) => reasonName.get(id) ?? "?").join(", ")}
                </span>
              </span>
              {!t.is_active && <span className="text-xs text-on-surface-variant">செயலற்றது / Inactive</span>}
              <EditButton onClick={() => setEditing({ t })} />
              <ActiveToggleButton active={t.is_active} busy={togglingId === t._id} onClick={() => toggle(t)} />
            </li>
          ))}
        </ul>
      )}
      <TemplateForm open={!!editing} template={editing?.t ?? null} onClose={() => setEditing(null)} />
    </section>
  );
}
