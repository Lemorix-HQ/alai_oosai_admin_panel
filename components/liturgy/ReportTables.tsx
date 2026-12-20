import Bi from "./Bi";
import { formatDate, formatPaise } from "@/lib/utils";
import type { Tally, Labelled } from "@/src/types/liturgy";

const SOURCE_LABEL: Record<string, { ta: string; en: string }> = {
  app: { ta: "செயலி", en: "App" },
  office: { ta: "அலுவலகம்", en: "Office" },
};

function Table<T extends Tally>({
  title, firstCol, rows, label, total,
}: {
  title: { ta: string; en: string };
  firstCol: { ta: string; en: string };
  rows: T[];
  label: (r: T) => React.ReactNode;
  total: Tally;
}) {
  return (
    <section className="bg-surface-container-lowest rounded-xl border overflow-x-auto" style={{ borderColor: "var(--outline-variant)" }}>
      <h3 className="px-4 pt-4 font-bold" style={{ color: "var(--primary)" }}><Bi ta={title.ta} en={title.en} /></h3>
      <table className="w-full text-sm mt-2">
        <thead>
          <tr className="text-left text-xs text-on-surface-variant">
            <th className="px-4 py-2"><Bi ta={firstCol.ta} en={firstCol.en} /></th>
            <th className="px-4 py-2 text-right"><Bi ta="பதிவுகள்" en="Bookings" /></th>
            <th className="px-4 py-2 text-right"><Bi ta="பெயர்கள்" en="Names" /></th>
            <th className="px-4 py-2 text-right"><Bi ta="தொகை" en="Amount" /></th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td colSpan={4} className="px-4 py-3 text-on-surface-variant">—</td></tr>
          ) : rows.map((r, i) => (
            <tr key={i} className="border-t" style={{ borderColor: "var(--outline-variant)" }}>
              <td className="px-4 py-2">{label(r)}</td>
              <td className="px-4 py-2 text-right">{r.bookings}</td>
              <td className="px-4 py-2 text-right">{r.names}</td>
              <td className="px-4 py-2 text-right">{formatPaise(r.amount)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t font-bold" style={{ borderColor: "var(--outline-variant)" }}>
            <td className="px-4 py-2"><Bi ta="மொத்தம்" en="Total" /></td>
            <td className="px-4 py-2 text-right">{total.bookings}</td>
            <td className="px-4 py-2 text-right">{total.names}</td>
            <td className="px-4 py-2 text-right">{formatPaise(total.amount)}</td>
          </tr>
        </tfoot>
      </table>
    </section>
  );
}

const named = (l: Labelled) => <Bi ta={l.name_ta ?? "—"} en={l.name_en} />;

export default function ReportTables({
  totals, by_source, by_template, by_reason, by_day,
}: {
  totals: Tally;
  by_source: (Tally & { source: string })[];
  by_template: (Tally & Labelled)[];
  by_reason: (Tally & Labelled)[];
  by_day: (Tally & { date: string })[];
}) {
  return (
    <div className="space-y-4">
      <Table title={{ ta: "மூலம் வாரியாக", en: "By source" }} firstCol={{ ta: "மூலம்", en: "Source" }} rows={by_source} total={totals}
        label={(r) => { const s = SOURCE_LABEL[r.source]; return s ? <Bi ta={s.ta} en={s.en} /> : r.source; }} />
      <Table title={{ ta: "வார்ப்புரு வாரியாக", en: "By template" }} firstCol={{ ta: "வார்ப்புரு", en: "Template" }} rows={by_template} total={totals} label={named} />
      <Table title={{ ta: "கருத்து வகை வாரியாக", en: "By reason" }} firstCol={{ ta: "கருத்து வகை", en: "Reason" }} rows={by_reason} total={totals} label={named} />
      <Table title={{ ta: "நாள் வாரியாக", en: "By day" }} firstCol={{ ta: "நாள்", en: "Day" }} rows={by_day} total={totals} label={(r) => formatDate(r.date)} />
    </div>
  );
}
