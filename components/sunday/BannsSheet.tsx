"use client";

import { useWording } from "@/hooks/useSundayPack";
import type { BannsDoc } from "@/src/types/sunday";
import { dotDate } from "./format";

/** The printed banns (திருமண அறிக்கைகள்) in the parish's fixed wording. */
export default function BannsSheet({ doc }: { doc: BannsDoc }) {
  const w = useWording();
  const father = w("banns.father", "தந்தை");
  const mother = w("banns.mother", "தாய்");
  const parents = w("banns.parents", "பெற்றோர்");
  return (
    <article className="force-light sheet sheet-wrap bg-surface-container-lowest rounded-xl border p-8 max-w-3xl mx-auto" style={{ borderColor: "var(--outline-variant)" }}>
      <div className="flex justify-between mb-5">
        <p className="text-lg font-bold underline">{w("banns.title", "திருமண அறிக்கைகள்")}</p>
        <p className="font-bold">{dotDate(doc.sunday)}</p>
      </div>
      {doc.couples.length === 0 && <p>இந்த ஞாயிறுக்கு திருமண அறிக்கை இல்லை / No banns for this Sunday</p>}
      {doc.couples.map((c) => (
        <section key={`${c.entry_id}-${c.reading_date}`} className="mb-6">
          {c.lines.map((l, i) => {
            const label = [father, mother, parents].map((x) => (l.startsWith(`${x} : `) ? [l, x, l.slice(x.length + 3)] : null)).find(Boolean);
            return label ? (
              <p key={i} className="ml-6"><span className="inline-block w-20">{label[1]}</span>: {label[2]}</p>
            ) : (
              <p key={i} className={i === 0 ? "font-bold" : i === c.lines.length - 1 ? "font-semibold mt-1" : "ml-6"}>{l}</p>
            );
          })}
        </section>
      ))}
      {doc.couples.length > 0 && <p className="mt-8 font-semibold">{doc.closing}</p>}
    </article>
  );
}
