"use client";

import { useState } from "react";
import Bi from "@/components/liturgy/Bi";
import { EditButton } from "@/components/liturgy/shared";
import { useChurches, useUpdateChurch } from "@/hooks/useChurches";
import type { Church } from "@/src/types/church";
import ChurchForm, { KIND_LABELS, MONTHS_TA } from "./ChurchForm";

const feastLabel = (c: Church) =>
  c.feast_date ? `${Number(c.feast_date.slice(3))} ${MONTHS_TA[Number(c.feast_date.slice(0, 2)) - 1]}` : null;

/** The parish church and its substations, chapels and shrines, as the Sunday documents name them. */
export default function ChurchesTab() {
  const { data, isLoading } = useChurches();
  const update = useUpdateChurch();
  const [editing, setEditing] = useState<{ church: Church | null } | null>(null);
  const churches = data?.data ?? [];

  if (isLoading) return <p className="text-sm text-on-surface-variant">ஏற்றுகிறது… / Loading…</p>;

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <button type="button" onClick={() => setEditing({ church: null })} className="px-3 py-1.5 rounded-lg text-xs font-bold" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
          <Bi ta="+ ஆலயம் சேர்" en="Add church" />
        </button>
      </div>
      <ul className="bg-surface-container-lowest rounded-xl shadow-sm divide-y" style={{ borderColor: "var(--outline-variant)" }}>
        {churches.map((c) => (
          <li key={c.id ?? "parish"} className={`flex flex-wrap items-center gap-3 px-4 py-3 ${c.status === "active" ? "" : "opacity-50"}`}>
            <span className="flex-1 min-w-[12rem]">
              <span className="font-semibold">{c.name_ta}</span>
              {c.short_name_ta && <span className="text-xs text-on-surface-variant"> · {c.short_name_ta}</span>}
              <span className="block text-xs text-on-surface-variant">{KIND_LABELS[c.kind]}</span>
            </span>
            <span className="text-xs text-on-surface-variant">
              {c.feast_ta ? `${c.feast_ta}${feastLabel(c) ? ` — ${feastLabel(c)}` : ""}` : "திருவிழா குறிக்கப்படவில்லை / No feast set"}
              {c.own_announcements ? " · தனி அறிவிப்புப் பக்கம் / Own announcements page" : ""}
            </span>
            {c.id ? (
              <>
                <EditButton onClick={() => setEditing({ church: c })} />
                <button
                  type="button"
                  disabled={update.isPending}
                  onClick={() => update.mutate({ id: c.id!, payload: { status: c.status === "active" ? "inactive" : "active" } })}
                  className="text-xs font-semibold underline"
                >
                  {c.status === "active" ? "நிறுத்து / Deactivate" : "செயல்படுத்து / Activate"}
                </button>
              </>
            ) : (
              <span className="text-xs text-on-surface-variant">பெயர், திருவிழா: பங்கு அமைப்புகள் / Name and feast: parish settings</span>
            )}
          </li>
        ))}
      </ul>
      <ChurchForm open={!!editing} church={editing?.church ?? null} onClose={() => setEditing(null)} />
    </div>
  );
}
