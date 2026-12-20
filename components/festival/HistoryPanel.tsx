"use client";

import SlideOver from "@/components/ui/SlideOver";
import StatusPill from "@/components/ui/StatusPill";
import Bi from "@/components/liturgy/Bi";
import { useFestivalHistory } from "@/hooks/useFestivals";
import { formatDate } from "@/lib/utils";
import { STATUS_LABEL } from "./status";
import { festivalCounts } from "./counts";
import type { Festival } from "@/src/types/festival";

/** Every year this festival has been kept, oldest first. */
export default function HistoryPanel({ seriesId, onOpen, onClose }: { seriesId: string; onOpen: (f: Festival) => void; onClose: () => void }) {
  const q = useFestivalHistory(seriesId);
  const rows = q.data?.data ?? [];
  return (
    <SlideOver open title="ஆண்டு வரலாறு / History by year" onClose={onClose}>
      {q.isLoading && <p className="text-sm text-on-surface-variant">ஏற்றுகிறது… / Loading…</p>}
      <ul className="space-y-2">
        {rows.map((f) => {
          const recorded = f.days.filter((d) => d.record).length;
          const s = STATUS_LABEL[f.status];
          return (
            <li key={f._id}>
              <button type="button" onClick={() => onOpen(f)} className="w-full text-left rounded-lg border px-3 py-2 bg-surface-container-lowest hover:bg-surface-container-low" style={{ borderColor: "var(--outline-variant)" }}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold">{f.year}</span>
                  <StatusPill label={`${s.ta} / ${s.en}`} tone={s.tone} />
                </div>
                <div className="text-xs text-on-surface-variant mt-1">
                  {f.start_date ? formatDate(f.start_date) : ""} – {f.end_date ? formatDate(f.end_date) : ""} · {festivalCounts(f).days} <Bi ta="நாட்கள்" en="days" className="inline" /> · {festivalCounts(f).ceremonies} <Bi ta="நிகழ்வுகள்" en="ceremonies" className="inline" />
                  {recorded > 0 && ` · ${recorded} recorded`}
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </SlideOver>
  );
}
