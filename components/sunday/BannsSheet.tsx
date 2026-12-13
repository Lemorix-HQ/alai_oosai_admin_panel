"use client";

import type { BannsDoc } from "@/src/types/sunday";
import { dotDate } from "./format";

/** The printed banns (திருமண அறிக்கைகள்) in the parish's fixed wording. */
export default function BannsSheet({ doc }: { doc: BannsDoc }) {
  return (
    <article className="sheet sheet-wrap bg-white rounded-xl border p-8 max-w-3xl mx-auto" style={{ borderColor: "#e2e8f0" }}>
      <div className="flex justify-between mb-5">
        <p className="text-lg font-bold underline">திருமண அறிக்கைகள்</p>
        <p className="font-bold">{dotDate(doc.sunday)}</p>
      </div>
      {doc.couples.length === 0 && <p>இந்த ஞாயிறுக்கு திருமண அறிக்கை இல்லை / No banns for this Sunday</p>}
      {doc.couples.map((c) => (
        <section key={`${c.entry_id}-${c.reading_date}`} className="mb-6">
          {c.lines.map((l, i) => {
            const label = l.match(/^(தந்தை|தாய்|பெற்றோர்) : (.*)$/);
            return label ? (
              <p key={i} className="ml-6"><span className="inline-block w-20">{label[1]}</span>: {label[2]}</p>
            ) : (
              <p key={i} className={i === 0 ? "font-bold" : l.startsWith("இது இவர்களுக்கு") ? "font-semibold mt-1" : "ml-6"}>{l}</p>
            );
          })}
        </section>
      ))}
      {doc.couples.length > 0 && <p className="mt-8 font-semibold">{doc.closing}</p>}
    </article>
  );
}
