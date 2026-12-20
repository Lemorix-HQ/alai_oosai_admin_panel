"use client";

import { useState } from "react";
import SlideOver from "@/components/ui/SlideOver";
import { Select, TamilTextInput, TextInput } from "@/components/ui/Field";
import { useCreateChurch, useUpdateChurch } from "@/hooks/useChurches";
import { BField, FormButtons, FormError, NOT_TAMIL, TAMIL_RE } from "@/components/liturgy/shared";
import type { Church, ChurchPayload } from "@/src/types/church";

export const KIND_LABELS: Record<string, string> = {
  parish: "பங்கு ஆலயம் / Parish church",
  substation: "பங்குக் கிளை / Substation",
  chapel: "சிற்றாலயம் / Chapel",
  shrine: "திருத்தலம் / Shrine",
};

export const MONTHS_TA = ["ஜனவரி", "பிப்ரவரி", "மார்ச்", "ஏப்ரல்", "மே", "ஜூன்", "ஜூலை", "ஆகஸ்ட்", "செப்டம்பர்", "அக்டோபர்", "நவம்பர்", "டிசம்பர்"];

const pad = (n: number) => String(n).padStart(2, "0");

/** Day and month pickers for a yearly feast, stored as mm-dd. */
export function FeastDatePicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [mm, dd] = value ? value.split("-") : ["", ""];
  const set = (m: string, d: string) => onChange(m && d ? `${m}-${d}` : "");
  return (
    <div className="grid grid-cols-2 gap-2">
      <Select value={dd ?? ""} onChange={(e) => set(mm ?? "", e.target.value)} aria-label="நாள் / Day">
        <option value="">நாள் / Day</option>
        {Array.from({ length: 31 }, (_, i) => <option key={i} value={pad(i + 1)}>{i + 1}</option>)}
      </Select>
      <Select value={mm ?? ""} onChange={(e) => set(e.target.value, dd ?? "")} aria-label="மாதம் / Month">
        <option value="">மாதம் / Month</option>
        {MONTHS_TA.map((m, i) => <option key={m} value={pad(i + 1)}>{m}</option>)}
      </Select>
    </div>
  );
}

/** Create or edit a substation, chapel or shrine. `church` null means create. */
export default function ChurchForm({ open, church, onClose }: { open: boolean; church: Church | null; onClose: () => void }) {
  if (!open) return null;
  return <Inner key={church?.id ?? "new"} church={church} onClose={onClose} />;
}

function Inner({ church, onClose }: { church: Church | null; onClose: () => void }) {
  const create = useCreateChurch();
  const update = useUpdateChurch();
  const [nameTa, setNameTa] = useState(church?.name_ta ?? "");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [kind, setKind] = useState<string>(church?.kind ?? "chapel");
  const [shortTa, setShortTa] = useState(church?.short_name_ta ?? "");
  const [feastTa, setFeastTa] = useState(church?.feast_ta ?? "");
  const [feastDate, setFeastDate] = useState(church?.feast_date ?? "");
  const [ownPage, setOwnPage] = useState(church?.own_announcements ?? false);
  const [sortOrder, setSortOrder] = useState(String(church?.sort_order ?? 0));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const busy = create.isPending || update.isPending;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!TAMIL_RE.test(nameTa)) errs.name_ta = NOT_TAMIL;
    if (shortTa.trim() && !TAMIL_RE.test(shortTa)) errs.short = NOT_TAMIL;
    if (feastTa.trim() && !TAMIL_RE.test(feastTa)) errs.feast = NOT_TAMIL;
    if (!church && !name.trim()) errs.name = "தேவை / Required";
    if (!church && !code.trim()) errs.code = "தேவை / Required";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setError(null);
    const common: Partial<ChurchPayload> = {
      name_ta: nameTa.trim(),
      kind: kind as ChurchPayload["kind"],
      // Blank on an edit clears the field; blank on a new church leaves it out.
      short_name_ta: shortTa.trim() || (church ? null : undefined),
      feast_ta: feastTa.trim() || (church ? null : undefined),
      feast_date: feastDate || (church ? null : undefined),
      own_announcements: ownPage,
      sort_order: Number(sortOrder) || 0,
    };
    const res = church?.id
      ? await update.mutateAsync({ id: church.id, payload: common })
      : await create.mutateAsync({ ...common, name: name.trim(), code: code.trim() } as ChurchPayload);
    if (res.success) onClose();
    else setError(res.message || "சேமிக்க இயலவில்லை / Could not save");
  }

  return (
    <SlideOver open title={church ? "ஆலயம் திருத்து / Edit church" : "புதிய ஆலயம் / New church"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <BField ta="பெயர்" en="Name in Tamil" required lang="tamil" error={errors.name_ta}>
          <TamilTextInput value={nameTa} onChange={(e) => setNameTa(e.target.value)} placeholder="புனித சவேரியார் சிற்றாலயம்" />
        </BField>
        {!church && (
          <div className="grid grid-cols-2 gap-3">
            <BField ta="ஆங்கிலப் பெயர்" en="Name in English" required lang="english" error={errors.name}>
              <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="St Xavier Chapel" />
            </BField>
            <BField ta="குறியீடு" en="Code" required error={errors.code}>
              <TextInput value={code} onChange={(e) => setCode(e.target.value)} placeholder="SXC" maxLength={8} />
            </BField>
          </div>
        )}
        <BField ta="வகை" en="Kind">
          <Select value={kind} onChange={(e) => setKind(e.target.value)}>
            {["substation", "chapel", "shrine"].map((k) => <option key={k} value={k}>{KIND_LABELS[k]}</option>)}
          </Select>
        </BField>
        <BField ta="அட்டவணையில் சுருக்கப் பெயர்" en="Short name on the Mass schedule" lang="tamil" error={errors.short}>
          <TamilTextInput value={shortTa} onChange={(e) => setShortTa(e.target.value)} placeholder="வேளைநகர்" />
        </BField>
        <BField ta="பாதுகாவலர் திருவிழா" en="Patron feast" lang="tamil" error={errors.feast}>
          <TamilTextInput value={feastTa} onChange={(e) => setFeastTa(e.target.value)} placeholder="புனித சவேரியார் திருவிழா" />
        </BField>
        <BField ta="திருவிழா நாள்" en="Feast day (every year)">
          <FeastDatePicker value={feastDate} onChange={setFeastDate} />
        </BField>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={ownPage} onChange={(e) => setOwnPage(e.target.checked)} />
          <span>தனி அறிவிப்புப் பக்கம் <span className="text-[11px] text-on-surface-variant">/ Own Sunday announcements page</span></span>
        </label>
        <BField ta="வரிசை" en="Order">
          <TextInput value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} inputMode="numeric" />
        </BField>
        <FormError message={error} />
        <FormButtons busy={busy} onClose={onClose} />
      </form>
    </SlideOver>
  );
}
