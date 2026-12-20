"use client";

import { usePrintTime, useWording } from "@/hooks/useSundayPack";
import type { Schedule } from "@/src/types/sunday";
import { dashDate } from "./format";

/** The printed Mass schedule (வார வழிபாட்டு நிகழ்வுகள்), laid out as the parish's own. */
export default function ScheduleSheet({ schedule, parishTa, place, priestTa }: { schedule: Schedule; parishTa: string; place?: string | null; priestTa?: string | null }) {
  const w = useWording();
  const printTime = usePrintTime();
  return (
    <article className="force-light sheet sheet-wrap bg-surface-container-lowest rounded-xl border p-8 max-w-3xl mx-auto" style={{ borderColor: "var(--outline-variant)" }}>
      <div className="text-center mb-4">
        <p className="font-bold">{w("schedule.title", "வார வழிபாட்டு நிகழ்வுகள்")}</p>
        <p className="font-bold">{parishTa}{place ? ` - ${place}` : ""}</p>
        <p className="font-bold">{dashDate(schedule.from)} – {dashDate(schedule.to)}</p>
      </div>
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr>
            {[w("schedule.col_date", "தேதி"), w("schedule.col_time", "நேரம்"), w("schedule.col_masses", "திருப்பலிகள்")].map((h) => (
              <th key={h} className="border border-black px-2 py-1 font-bold text-center">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {schedule.days.map((d) => (
            <tr key={d.date} className="align-top">
              <td className="border border-black px-2 py-1 text-center font-bold whitespace-nowrap">{dashDate(d.date)}<br />{d.weekday_ta}</td>
              <td className="border border-black px-2 py-1 whitespace-nowrap">
                {d.title_ta && <div>&nbsp;</div>}
                {d.rows.map((r) => <div key={r.key}>{printTime(r.time) || " "}</div>)}
              </td>
              <td className="border border-black px-2 py-1">
                {d.title_ta && <div className="text-center font-bold">{d.title_ta}</div>}
                {d.rows.map((r) => (
                  <div key={r.key}>– {r.text_ta}{r.leader ? ` - (${r.leader.text_ta})` : ""}</div>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="text-right mt-8">
        <p className="font-bold">{w("schedule.signature", "பங்குத்தந்தை")}</p>
        {priestTa && <p className="font-bold">{priestTa}</p>}
      </div>
    </article>
  );
}
