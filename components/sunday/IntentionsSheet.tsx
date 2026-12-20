"use client";

import { formatDateTimeIST } from "@/lib/utils";
import type { Church } from "@/src/types/church";
import { usePrintTime, useWording } from "@/hooks/useSundayPack";
import type { IntentionsDoc } from "@/src/types/sunday";
import { dashDate } from "./format";

/** The printed death remembrance (இறந்தோர் நினைவு), the other intentions after it unless departed-only. */
export default function IntentionsSheet({ doc, churches, parishTa }: { doc: IntentionsDoc; churches: Church[]; parishTa: string }) {
  const churchName = (id: string | null) => churches.find((c) => c.id === id)?.name_ta ?? churches[0]?.name_ta ?? "";
  const w = useWording();
  const printTime = usePrintTime();
  const heading = doc.departed_only ? w("intentions.title", "இறந்தோர் நினைவு") : w("intentions.title_all", "இறந்தோர் நினைவு மற்றும் திருப்பலி கருத்துகள்");
  const range = doc.from === doc.to ? dashDate(doc.from) : `${dashDate(doc.from)} – ${dashDate(doc.to)}`;
  return (
    <article className="force-light sheet sheet-wrap bg-surface-container-lowest rounded-xl border p-8 max-w-3xl mx-auto" style={{ borderColor: "var(--outline-variant)" }}>
      <div className="text-center mb-5">
        <p className="font-bold">{parishTa}</p>
        <p className="text-lg font-bold">{heading}</p>
        <p className="font-bold">{range}</p>
      </div>
      {doc.days.length === 0 && <p className="text-center">இந்தக் காலத்தில் கருத்துகள் இல்லை / No intentions in this period</p>}
      {doc.days.map((d) => (
        <section key={d.date} className="mb-4">
          <h3 className="font-bold border-b border-black mb-1">{dashDate(d.date)} {d.weekday_ta}</h3>
          {d.masses.map((m, i) => (
            <div key={`${m.time}-${i}`} className="mb-2">
              <p className="font-semibold">{printTime(m.time)} — {m.name_ta} ({churchName(m.church_id)})</p>
              {m.groups.map((g) => (
                <div key={g.reason_ta ?? "-"} className="ml-4">
                  <p className="font-semibold">{g.reason_ta}:</p>
                  <p className="ml-4">{g.names.join(", ")}</p>
                </div>
              ))}
            </div>
          ))}
        </section>
      ))}
      <p className="text-[10px] text-on-surface-variant mt-6">உருவாக்கப்பட்டது / Generated {formatDateTimeIST(doc.generated_at)}</p>
    </article>
  );
}
