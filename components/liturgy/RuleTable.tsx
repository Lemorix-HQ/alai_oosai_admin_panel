"use client";

import { useState } from "react";
import { formatDate } from "@/lib/utils";
import { useMassRules, useRetireMassRule } from "@/hooks/useLiturgy";
import type { MassRule } from "@/src/types/liturgy";
import Bi from "./Bi";
import RuleForm from "./RuleForm";
import { FormError } from "./shared";

/** The parish's recurring Mass rules: who is closed to intentions, and the repeating Mass changes calendar entries made. */
export default function RuleTable() {
  const { data, isLoading } = useMassRules();
  const retire = useRetireMassRule();
  const [adding, setAdding] = useState(false);
  const [showRetired, setShowRetired] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const rows = (data?.data ?? []).filter((r) => showRetired || r.is_active);

  async function stop(r: MassRule) {
    setError(null);
    setBusyId(r._id);
    try {
      let res = await retire.mutateAsync({ id: r._id });
      // A change whose Masses hold bookings asks first.
      if (!res.success && /intentions are booked/i.test(res.message ?? "") && window.confirm(res.message)) {
        res = await retire.mutateAsync({ id: r._id, confirm: true });
      }
      if (!res.success) setError(res.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="bg-surface-container-lowest rounded-xl border" style={{ borderColor: "var(--outline-variant)" }}>
      <header className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: "var(--outline-variant)" }}>
        <h3 className="font-bold" style={{ color: "var(--primary)" }}><Bi ta="விதிகள்" en="Rules" /></h3>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1.5 text-xs text-on-surface-variant">
            <input type="checkbox" checked={showRetired} onChange={(e) => setShowRetired(e.target.checked)} />
            நீக்கியவை / Show retired
          </label>
          <button type="button" onClick={() => setAdding(true)} className="px-3 py-1.5 rounded-lg text-xs font-bold" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
            <Bi ta="+ விதி சேர்" en="Add rule" />
          </button>
        </div>
      </header>
      <div className="px-4 pt-3"><FormError message={error} /></div>
      {isLoading ? (
        <p className="px-4 py-3 text-sm text-on-surface-variant">ஏற்றுகிறது… / Loading…</p>
      ) : rows.length === 0 ? (
        <p className="px-4 py-3 text-sm text-on-surface-variant">விதிகள் இல்லை / No rules yet</p>
      ) : (
        <ul className="divide-y" style={{ borderColor: "var(--outline-variant)" }}>
          {rows.map((r) => (
            <li key={r._id} className={`flex flex-wrap items-center gap-3 px-4 py-3 ${r.is_active ? "" : "opacity-50"}`}>
              <span className="flex-1 min-w-[14rem]">
                <Bi ta={r.summary.ta} en={r.summary.en} />
                {(r.starts_on || r.ends_on) && (
                  <span className="block text-[11px] text-on-surface-variant">
                    {r.starts_on ? formatDate(r.starts_on) : "…"} – {r.ends_on ? formatDate(r.ends_on) : "…"}
                  </span>
                )}
                <span className="block text-[11px] text-on-surface-variant">{r.reason_ta}{r.reason_en ? ` / ${r.reason_en}` : ""}</span>
              </span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded" style={{ backgroundColor: r.kind === "change" ? "var(--warning-container)" : "var(--primary-tint)", color: "var(--primary)" }}>
                {r.kind === "change" ? "திருப்பலி மாற்றம் / Mass change" : "கருத்து விதி / Intentions rule"}
              </span>
              {r.is_active ? (
                <button type="button" disabled={busyId === r._id} onClick={() => stop(r)} className="px-3 py-1.5 rounded-lg border text-xs font-semibold disabled:opacity-50" style={{ borderColor: "var(--outline-variant)", color: "var(--on-error-container)" }}>
                  <Bi ta="நீக்கு" en="Retire" />
                </button>
              ) : (
                <span className="text-xs text-on-surface-variant">நீக்கப்பட்டது / Retired</span>
              )}
            </li>
          ))}
        </ul>
      )}
      <RuleForm open={adding} onClose={() => setAdding(false)} />
    </section>
  );
}
