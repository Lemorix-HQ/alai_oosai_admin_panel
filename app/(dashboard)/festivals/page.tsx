"use client";

import { useMemo, useState } from "react";
import PageShell from "@/components/ui/PageShell";
import EmptyState from "@/components/ui/EmptyState";
import StatusPill from "@/components/ui/StatusPill";
import { Select } from "@/components/ui/Field";
import Bi from "@/components/liturgy/Bi";
import { FormError } from "@/components/liturgy/shared";
import FestivalForm from "@/components/festival/FestivalForm";
import HistoryPanel from "@/components/festival/HistoryPanel";
import { STATUS_LABEL } from "@/components/festival/status";
import { festivalCounts } from "@/components/festival/counts";
import { useFestivals } from "@/hooks/useFestivals";
import { useSubstations } from "@/hooks/useStructure";
import { formatDate, todayIST } from "@/lib/utils";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import type { Festival } from "@/src/types/festival";

const DAY_MS = 86_400_000;
const daysUntil = (iso: string) => Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${todayIST()}T00:00:00Z`)) / DAY_MS);

export default function FestivalsPage() {
  const { can } = useSession();
  const allowed = can(P.festival.read);
  const canManage = can(P.festival.manage);
  const [year, setYear] = useState("");
  const [church, setChurch] = useState("");
  const [open, setOpen] = useState<{ festival: Festival | null } | null>(null);
  const [historyOf, setHistoryOf] = useState<string | null>(null);
  // A cancelled festival stays on record but is out of the way until asked for.
  const [showCancelled, setShowCancelled] = useState(false);

  const q = useFestivals({ year: year ? Number(year) : undefined, substation_id: church || undefined }, allowed);
  const { data: subRes } = useSubstations();
  const names = useMemo(() => new Map((subRes?.data ?? []).map((s) => [s._id, s.name_ta || s.name])), [subRes]);
  const thisYear = Number(todayIST().slice(0, 4));

  if (!allowed) {
    return (
      <PageShell title="திருவிழாக்கள் / Festivals">
        <div className="bg-surface-container-lowest rounded-xl border" style={{ borderColor: "var(--outline-variant)" }}>
          <EmptyState icon="lock" title="அனுமதி இல்லை / You do not have permission" description="இந்தப் பக்கத்தைப் பார்க்க அனுமதி இல்லை. / You are not allowed to view this page." />
        </div>
      </PageShell>
    );
  }

  const all = q.data?.data ?? [];
  const hidden = showCancelled ? 0 : all.filter((f) => f.status === "cancelled").length;
  const rows = showCancelled ? all : all.filter((f) => f.status !== "cancelled");
  return (
    <PageShell title="திருவிழாக்கள் / Festivals" subtitle="ஒவ்வொரு ஆலயத்தின் ஆண்டுத் திருவிழா நிகழ்ச்சி நிரல் / Each church's yearly festival programme">
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <Select value={year} onChange={(e) => setYear(e.target.value)} className="max-w-[9rem]" aria-label="Year">
          <option value="">அனைத்து ஆண்டுகள் / All years</option>
          {[thisYear - 1, thisYear, thisYear + 1, thisYear + 2].map((y) => <option key={y} value={y}>{y}</option>)}
        </Select>
        <Select value={church} onChange={(e) => setChurch(e.target.value)} className="max-w-[16rem]" aria-label="Church">
          <option value="">அனைத்து ஆலயங்கள் / All churches</option>
          <option value="main">பங்குக் கோயில் / Main church</option>
          {(subRes?.data ?? []).filter((s) => s.status === "active").map((s) => <option key={s._id} value={s._id}>{s.name_ta || s.name}</option>)}
        </Select>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={showCancelled} onChange={(e) => setShowCancelled(e.target.checked)} />
          <span>ரத்தானவற்றைக் காட்டு <span className="text-[11px] text-on-surface-variant">/ Show cancelled</span></span>
        </label>
        {canManage && (
          <button type="button" onClick={() => setOpen({ festival: null })} className="ml-auto px-4 py-2 rounded-lg text-sm font-bold" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
            <Bi ta="புதிய திருவிழா" en="New festival" />
          </button>
        )}
        {q.isLoading && <span className="text-sm text-on-surface-variant">ஏற்றுகிறது… / Loading…</span>}
      </div>

      {q.data && !q.data.success && <FormError message={q.data.message || "ஏற்ற இயலவில்லை / Could not load"} />}
      {q.data?.success && rows.length === 0 && (
        <div className="bg-surface-container-lowest rounded-xl border" style={{ borderColor: "var(--outline-variant)" }}>
          <EmptyState icon="celebration" title="திருவிழாக்கள் இல்லை / No festivals yet" description={hidden > 0 ? "ரத்தானவை மட்டுமே உள்ளன — காட்ட மேலே தேர்வு செய்யவும். / Only cancelled festivals exist — tick Show cancelled to see them." : "புதிய திருவிழாவைச் சேர்க்கவும். / Add the first festival."} />
        </div>
      )}
      {hidden > 0 && rows.length > 0 && (
        <p className="text-xs text-on-surface-variant mb-2">{hidden} ரத்தானவை மறைக்கப்பட்டுள்ளன / {hidden} cancelled hidden</p>
      )}
      <ul className="space-y-2">
        {rows.map((f) => {
          const s = STATUS_LABEL[f.status];
          // A draft starting within 90 days wants the priest's eye: confirm it, or it never reaches the calendar.
          const attention = f.status === "draft" && f.start_date !== null && daysUntil(f.start_date) >= 0 && daysUntil(f.start_date) <= 90;
          return (
            <li key={f._id}>
              <button type="button" onClick={() => setOpen({ festival: f })} className="w-full text-left rounded-xl border bg-surface-container-lowest px-4 py-3 hover:bg-surface-container-low" style={{ borderColor: attention ? "var(--warning)" : "var(--outline-variant)" }}>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold">{f.name_ta}</span>
                  <span className="text-xs text-on-surface-variant">{f.year}</span>
                  <StatusPill label={`${s.ta} / ${s.en}`} tone={s.tone} />
                  {attention && <StatusPill label="உறுதி செய்ய வேண்டும் / Needs confirming" tone="warning" icon="priority_high" />}
                </div>
                <div className="text-xs text-on-surface-variant mt-1">
                  {f.substation_id ? names.get(f.substation_id) ?? "—" : "பங்குக் கோயில் / Main church"} · {f.start_date ? formatDate(f.start_date) : ""} – {f.end_date ? formatDate(f.end_date) : ""} · {festivalCounts(f).days} <Bi ta="நாட்கள்" en="days" className="inline" /> · {festivalCounts(f).ceremonies} <Bi ta="நிகழ்வுகள்" en="ceremonies" className="inline" />
                </div>
              </button>
            </li>
          );
        })}
      </ul>

      {open && <FestivalForm festival={open.festival} canManage={canManage} onClose={() => setOpen(null)} onHistory={setHistoryOf} />}
      {historyOf && (
        <HistoryPanel seriesId={historyOf} onClose={() => setHistoryOf(null)} onOpen={(f) => { setHistoryOf(null); setOpen({ festival: f }); }} />
      )}
    </PageShell>
  );
}
