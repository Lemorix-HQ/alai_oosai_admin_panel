"use client";

import Bi from "@/components/liturgy/Bi";
import type { RegisterIssue, RegisterStats, RegisterType } from "@/types/office";

type Tone = "info" | "notice";
const DOT: Record<Tone, string> = { info: "var(--primary)", notice: "var(--warning)" };
const TYPES: RegisterType[] = ["baptism", "communion", "confirmation", "marriage", "death"];
const fmt = (n: number) => n.toLocaleString("en-IN");

interface Line {
  key: string;
  tone: Tone;
  ta: string;
  en: string;
  /** Set when the entries behind the count can be listed. */
  issue?: RegisterIssue;
}

/** The gaps in the books, one calm line each. */
export function worthALookLines(health: RegisterStats["health"], totals: RegisterStats["totals"]): Line[] {
  const lines: Line[] = [];
  const add = (key: string, tone: Tone, n: number, ta: string, en: string, issue?: RegisterIssue) => {
    if (n > 0) lines.push({ key, tone, ta: `${fmt(n)} ${ta}`, en: `${fmt(n)} ${en}`, issue });
  };
  add("future", "notice", health.future_dated, "பதிவு எதிர்காலத் தேதியுடன் உள்ளது", health.future_dated === 1 ? "entry is dated in the future" : "entries are dated in the future", "future");
  add("nodate", "notice", health.missing_date, "பதிவுக்குத் தேதி இல்லை", health.missing_date === 1 ? "entry has no date" : "entries have no date", "no_date");
  add("noname", "info", health.baptism_missing_name, "திருமுழுக்குப் பதிவுகளில் பெயர் இல்லை", health.baptism_missing_name === 1 ? "baptism has no name" : "baptisms have no name", "no_name");
  add("nosex", "info", health.baptism_missing_sex, "திருமுழுக்குப் பதிவுகளில் பாலினம் இல்லை", health.baptism_missing_sex === 1 ? "baptism has no sex recorded" : "baptisms have no sex recorded", "no_sex");
  add("pre1970", "info", health.pre_1970_marriages, "திருமணங்கள் 1970-க்கு முந்தையவை (புத்தகம் உண்மையில் பின்னர்தான் தொடங்குகிறது)", health.pre_1970_marriages === 1 ? "marriage is from before 1970 (the book effectively starts later)" : "marriages are from before 1970 (the book effectively starts later)", "pre_1970");

  const total = TYPES.reduce((a, t) => a + (totals[t]?.count ?? 0), 0);
  const unlinked = TYPES.reduce((a, t) => a + (health.unlinked[t] ?? 0), 0);
  if (total > 0) {
    const linkedPct = Math.floor(((total - unlinked) / total) * 1000) / 10;
    if (unlinked / total >= 0.99) {
      lines.push({ key: "unlinked", tone: "info", ta: "எந்தப் பதிவும் இன்னும் குடும்பத்துடன் இணைக்கப்படவில்லை", en: "No entries are linked to a family yet" });
    } else if (unlinked > 0) {
      lines.push({ key: "unlinked", tone: "info", ta: `${linkedPct}% பதிவுகள் குடும்பத்துடன் இணைக்கப்பட்டுள்ளன`, en: `${linkedPct}% of entries are linked to a family` });
    }
  }
  for (const t of ["communion", "confirmation"] as const) {
    if ((totals[t]?.count ?? 0) === 0) {
      lines.push(
        t === "communion"
          ? { key: t, tone: "info", ta: "முதல் நற்கருணைப் பதிவுகள் இன்னும் உள்ளிடப்படவில்லை", en: "First Communion entries are not entered yet" }
          : { key: t, tone: "info", ta: "உறுதிப்பூசுதல் பதிவுகள் இன்னும் உள்ளிடப்படவில்லை", en: "Confirmation entries are not entered yet" },
      );
    }
  }
  return lines;
}

export default function WorthALook({ health, totals, onOpen }: { health: RegisterStats["health"]; totals: RegisterStats["totals"]; onOpen?: (issue: RegisterIssue) => void }) {
  const lines = worthALookLines(health, totals);
  return (
    <section className="bg-surface-container-lowest rounded-xl p-4 shadow-sm space-y-3" aria-label="கவனிக்க வேண்டியவை / Worth a look">
      <h3 className="text-sm font-bold text-on-surface">
        <Bi ta="கவனிக்க வேண்டியவை" en="Worth a look" />
      </h3>
      {lines.length === 0 ? (
        <p className="text-sm text-on-surface-variant">
          <Bi ta="குறிப்பிட ஒன்றுமில்லை" en="Nothing to flag" />
        </p>
      ) : (
        <ul className="space-y-2">
          {lines.map((l) => (
            <li key={l.key} className="flex items-start gap-3 text-sm text-on-surface">
              <span className="mt-1.5 inline-block h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: DOT[l.tone] }} aria-hidden="true" />
              <Bi ta={l.ta} en={l.en} />
              {l.issue && onOpen && (
                <button
                  type="button"
                  onClick={() => onOpen(l.issue!)}
                  className="ml-auto shrink-0 rounded-full border border-outline-variant px-3 py-0.5 text-xs font-bold text-primary lift-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <Bi ta="பார் →" en="View →" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
