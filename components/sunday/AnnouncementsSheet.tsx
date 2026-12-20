"use client";

import { useWording } from "@/hooks/useSundayPack";
import type { AnnouncementsDoc } from "@/src/types/sunday";

/** The printed Sunday announcements: one page per church, as the parish lays them out. */
export default function AnnouncementsSheet({ doc }: { doc: AnnouncementsDoc }) {
  const w = useWording();
  return (
    <div className="force-light sheet-wrap space-y-6">
      {doc.pages.map((p, i) => (
        <article key={p.church_id ?? "parish"} className={`sheet bg-surface-container-lowest rounded-xl border p-8 max-w-3xl mx-auto ${i < doc.pages.length - 1 ? "page-break" : ""}`} style={{ borderColor: "var(--outline-variant)" }}>
          <div className="flex justify-between items-baseline">
            <p className="text-xl font-bold">{p.church_ta}</p>
            <p className="font-bold">{p.date}</p>
          </div>
          {doc.title_ta && <p className="text-center font-bold mt-2">{doc.title_ta}</p>}
          {(p.leaders_this.length > 0 || p.leaders_next.length > 0) && (
            <div className="mt-3">
              <p className="font-bold">{w("ann.leaders", "ஞாயிறு வழிபாட்டை சிறப்பிப்போர்:")}</p>
              {p.leaders_this.length > 0 && (
                <p className="ml-6 font-semibold"><span className="inline-block w-28">{w("ann.this_week", "இந்த வாரம்")}</span>- {p.leaders_this.join(", ")}</p>
              )}
              {p.leaders_next.length > 0 && (
                <p className="ml-6 font-semibold"><span className="inline-block w-28">{w("ann.next_week", "அடுத்த வாரம்")}</span>- {p.leaders_next.join(", ")}</p>
              )}
            </div>
          )}
          <ol className="list-decimal ml-6 mt-4 space-y-2 leading-relaxed text-justify">
            {p.items.map((t, k) => <li key={k}>{t}</li>)}
          </ol>
          {p.items.length === 0 && <p className="mt-4 text-on-surface-variant">அறிவிப்பு இல்லை / No announcements</p>}
        </article>
      ))}
    </div>
  );
}
