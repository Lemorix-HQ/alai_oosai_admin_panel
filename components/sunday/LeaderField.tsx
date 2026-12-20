"use client";

import { useMemo, useState } from "react";
import { formatDate } from "@/lib/utils";
import { useAnbiyams } from "@/hooks/useStructure";
import { useSodalities } from "@/hooks/useSodalities";
import { useLastLed } from "@/hooks/useSundayPack";
import type { Leader } from "@/src/types/sunday";

/**
 * Who leads a Mass (ஞாயிறு வழிபாட்டை சிறப்பிப்போர்): an Anbiyam, a sodality, or
 * typed text such as "புனித அந்திரேயா வணக்கம் கொண்டாடும் குடும்பத்தார்". Shows
 * when the chosen Anbiyam or sodality last led, so the priest can spread the turns.
 */
export default function LeaderField({ value, onChange, disabled }: { value: Leader | null; onChange: (l: Leader | null) => void; disabled?: boolean }) {
  const anbiyamRes = useAnbiyams().data;
  const sodalityRes = useSodalities({ limit: "200", status: "active" }).data;
  const [typing, setTyping] = useState(value?.kind === "text");
  const [text, setText] = useState(value?.kind === "text" ? value.text_ta : "");
  const last = useLastLed(value?.kind === "text" ? undefined : value?.kind, value?.ref_id);

  const options = useMemo(() => [
    ...(anbiyamRes?.data ?? []).map((a) => ({ v: `anbiyam:${a._id}`, kind: "anbiyam" as const, id: a._id, ta: `${a.name_ta || a.name} அன்பியம்` })),
    ...(sodalityRes?.data?.rows ?? []).map((s) => ({ v: `sodality:${s._id}`, kind: "sodality" as const, id: s._id, ta: s.name_ta || s.name })),
  ], [anbiyamRes, sodalityRes]);

  const current = value && value.kind !== "text" ? `${value.kind}:${value.ref_id}` : typing ? "__text" : "";

  return (
    <div className="flex flex-col gap-1 min-w-[14rem]">
      <select
        className="border rounded-md px-2 py-1 text-sm"
        style={{ borderColor: "var(--outline-variant)" }}
        disabled={disabled}
        value={current}
        onChange={(e) => {
          const v = e.target.value;
          if (v === "") { setTyping(false); onChange(null); return; }
          if (v === "__text") { setTyping(true); return; }
          const o = options.find((x) => x.v === v);
          if (o) { setTyping(false); onChange({ kind: o.kind, ref_id: o.id, text_ta: o.ta }); }
        }}
        aria-label="வழிநடத்துவோர் / Leader"
      >
        <option value="">— வழிநடத்துவோர் / Leader —</option>
        <optgroup label="அன்பியங்கள் / Anbiyams">
          {options.filter((o) => o.kind === "anbiyam").map((o) => <option key={o.v} value={o.v}>{o.ta}</option>)}
        </optgroup>
        <optgroup label="சபைகள் / Sodalities">
          {options.filter((o) => o.kind === "sodality").map((o) => <option key={o.v} value={o.v}>{o.ta}</option>)}
        </optgroup>
        <option value="__text">✎ தட்டச்சு செய் / Type it</option>
      </select>
      {typing && (
        <input
          className="border rounded-md px-2 py-1 text-sm"
          style={{ borderColor: "var(--outline-variant)" }}
          value={text}
          disabled={disabled}
          placeholder="புனித அந்திரேயா வணக்கம் கொண்டாடும் குடும்பத்தார்"
          onChange={(e) => setText(e.target.value)}
          onBlur={() => onChange(text.trim() ? { kind: "text", text_ta: text.trim() } : null)}
        />
      )}
      {value && value.kind !== "text" && last.data?.success && (
        <span className="text-[11px] text-on-surface-variant">
          {last.data.data?.date
            ? `கடைசியாக வழிநடத்தியது ${formatDate(last.data.data.date)} / Last led ${formatDate(last.data.data.date)}`
            : "இதுவரை இல்லை / Not led before"}
        </span>
      )}
    </div>
  );
}
