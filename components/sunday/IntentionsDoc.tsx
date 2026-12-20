"use client";

import { DateInput } from "@/components/ui/Field";
import Bi from "@/components/liturgy/Bi";
import { FormError } from "@/components/liturgy/shared";
import { useChurches } from "@/hooks/useChurches";
import { useIntentionsDoc, useUpdatePackDoc } from "@/hooks/useSundayPack";
import type { DocState } from "@/src/types/sunday";
import { addDays } from "./format";
import IntentionsSheet from "./IntentionsSheet";

/** The death-remembrance tab: a day or the pack's week, departed only or with the other intentions. */
export default function IntentionsDoc({ sunday, state, parishTa }: { sunday: string; state: DocState | undefined; parishTa: string }) {
  const update = useUpdatePackDoc(sunday);
  const from = state?.from ?? sunday;
  const to = state?.to ?? addDays(sunday, 7);
  const departedOnly = state?.departed_only ?? false;
  const isDay = from === to;
  const q = useIntentionsDoc(sunday, { from, to, departed_only: departedOnly });
  const churches = useChurches().data?.data ?? [];

  const set = (payload: { from?: string; to?: string; departed_only?: boolean }) => update.mutate({ doc: "intentions", payload });

  return (
    <div>
      <div className="no-print flex flex-wrap items-center gap-3 mb-4 text-sm">
        <label className="flex items-center gap-1">
          <input type="radio" checked={!isDay} onChange={() => set({ from: sunday, to: addDays(sunday, 7) })} />
          <Bi ta="வாரம்" en="Week" />
        </label>
        <label className="flex items-center gap-1">
          <input type="radio" checked={isDay} onChange={() => set({ from: sunday, to: sunday })} />
          <Bi ta="ஒரு நாள்" en="One day" />
        </label>
        {isDay && (
          <DateInput value={from} onValueChange={(v) => { if (v) set({ from: v, to: v }); }} />
        )}
        <label className="flex items-center gap-1">
          <input type="checkbox" checked={departedOnly} onChange={(e) => set({ departed_only: e.target.checked })} />
          <Bi ta="இறந்தோர் நினைவு மட்டும்" en="Departed only" />
        </label>
      </div>
      {q.isLoading && <p className="text-sm text-on-surface-variant">ஏற்றுகிறது… / Loading…</p>}
      {q.data && !q.data.success && <FormError message={q.data.message} />}
      {q.data?.success && q.data.data && <IntentionsSheet doc={q.data.data} churches={churches} parishTa={parishTa} />}
    </div>
  );
}
