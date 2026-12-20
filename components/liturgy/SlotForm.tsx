"use client";

import { useState } from "react";
import SlideOver from "@/components/ui/SlideOver";
import { Select, TamilTextInput, TextInput } from "@/components/ui/Field";
import { useCreateMassSlot, useUpdateMassSlot } from "@/hooks/useLiturgy";
import { useChurches } from "@/hooks/useChurches";
import type { MassSlot } from "@/src/types/liturgy";
import { BField, FormButtons, FormError, NOT_TAMIL, TAMIL_RE, TIME_RE, WEEKDAYS_EN, WEEKDAYS_TA, WEEKS_OF_MONTH, optEdit, optInt } from "./shared";

/** Create or edit one weekly Mass. `slot` null means create; `defaultWeekday` pre-fills a new one. */
export default function SlotForm({
  open, slot, defaultWeekday = 0, onClose,
}: { open: boolean; slot: MassSlot | null; defaultWeekday?: number; onClose: () => void }) {
  if (!open) return null;
  return <Inner key={slot?._id ?? `new-${defaultWeekday}`} slot={slot} defaultWeekday={defaultWeekday} onClose={onClose} />;
}

function Inner({ slot, defaultWeekday, onClose }: { slot: MassSlot | null; defaultWeekday: number; onClose: () => void }) {
  const create = useCreateMassSlot();
  const update = useUpdateMassSlot();
  const [weekday, setWeekday] = useState(String(slot?.weekday ?? defaultWeekday));
  const [time, setTime] = useState(slot?.time ?? "");
  const [nameTa, setNameTa] = useState(slot?.name_ta ?? "");
  const [nameEn, setNameEn] = useState(slot?.name_en ?? "");
  const [accepts, setAccepts] = useState(slot?.accepts_intentions ?? true);
  const [maxNames, setMaxNames] = useState(slot?.max_names != null ? String(slot.max_names) : "");
  const [recurrence, setRecurrence] = useState<"weekly" | "monthly">(slot?.recurrence ?? "weekly");
  const [week, setWeek] = useState(String(slot?.week_of_month ?? 1));
  const [rowType, setRowType] = useState<"mass" | "service">(slot?.row_type ?? "mass");
  const [church, setChurch] = useState(slot?.substation_id ?? "");
  const churches = (useChurches().data?.data ?? []).filter((c) => c.id && c.status === "active");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const busy = create.isPending || update.isPending;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!TIME_RE.test(time.trim())) errs.time = "24 மணி HH:mm / 24-hour HH:mm, e.g. 06:30";
    if (!TAMIL_RE.test(nameTa)) errs.name_ta = NOT_TAMIL;
    if (maxNames.trim() !== "" && (!Number.isInteger(Number(maxNames)) || Number(maxNames) < 1)) errs.max = "1 அல்லது அதற்கு மேல் / 1 or more";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setError(null);
    const payload = {
      weekday: Number(weekday),
      time: time.trim(),
      name_ta: nameTa.trim(),
      name_en: optEdit(nameEn, !!slot),
      accepts_intentions: rowType === "service" ? false : accepts,
      max_names: optInt(maxNames),
      recurrence,
      week_of_month: recurrence === "monthly" ? Number(week) : null,
      row_type: rowType,
      substation_id: church || null,
    };
    const res = slot ? await update.mutateAsync({ id: slot._id, payload }) : await create.mutateAsync(payload);
    if (res.success) onClose();
    else setError(res.message || "சேமிக்க இயலவில்லை / Could not save");
  }

  return (
    <SlideOver open title={slot ? "திருப்பலி திருத்து / Edit Mass" : "புதிய திருப்பலி / New Mass"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <BField ta="கிழமை" en="Weekday">
            <Select value={weekday} onChange={(e) => setWeekday(e.target.value)}>
              {WEEKDAYS_TA.map((d, i) => <option key={d} value={i}>{d} / {WEEKDAYS_EN[i]}</option>)}
            </Select>
          </BField>
          <BField ta="நேரம்" en="Time (24-hour)" required error={errors.time}>
            <TextInput value={time} onChange={(e) => setTime(e.target.value)} placeholder="06:30" maxLength={5} pattern="([01][0-9]|2[0-3]):[0-5][0-9]" inputMode="numeric" />
          </BField>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <BField ta="நிகழும் முறை" en="Repeats">
            <Select value={recurrence} onChange={(e) => setRecurrence(e.target.value as "weekly" | "monthly")}>
              <option value="weekly">ஒவ்வொரு வாரமும் / Every week</option>
              <option value="monthly">மாதந்தோறும் / Monthly</option>
            </Select>
          </BField>
          {recurrence === "monthly" && (
            <BField ta="மாதத்தின் வாரம்" en="Week of the month">
              <Select value={week} onChange={(e) => setWeek(e.target.value)}>
                {WEEKS_OF_MONTH.map((w) => <option key={w.value} value={w.value}>{w.ta} / {w.en}</option>)}
              </Select>
            </BField>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <BField ta="வகை" en="Type">
            <Select value={rowType} onChange={(e) => setRowType(e.target.value as "mass" | "service")}>
              <option value="mass">திருப்பலி / Mass</option>
              <option value="service">வழிபாடு / Service (rosary, benediction, baptism)</option>
            </Select>
          </BField>
          <BField ta="ஆலயம்" en="Church">
            <Select value={church} onChange={(e) => setChurch(e.target.value)}>
              <option value="">பங்கு ஆலயம் / Parish church</option>
              {churches.map((c) => <option key={c.id!} value={c.id!}>{c.name_ta}</option>)}
            </Select>
          </BField>
        </div>
        <BField ta="பெயர்" en="Name in Tamil" required lang="tamil" error={errors.name_ta}>
          <TamilTextInput value={nameTa} onChange={(e) => setNameTa(e.target.value)} placeholder="காலைத் திருப்பலி" />
        </BField>
        <BField ta="ஆங்கிலப் பெயர்" en="Name in English" lang="english">
          <TextInput value={nameEn} onChange={(e) => setNameEn(e.target.value)} placeholder="Morning Mass" />
        </BField>
        {rowType === "mass" && (
          <>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={accepts} onChange={(e) => setAccepts(e.target.checked)} />
              <span>கருத்துகள் ஏற்கும் <span className="text-[11px] text-on-surface-variant">/ Accepts intentions</span></span>
            </label>
            <BField ta="அதிகபட்ச பெயர்கள்" en="Max names (blank = no limit)" error={errors.max}>
              <TextInput value={maxNames} onChange={(e) => setMaxNames(e.target.value)} inputMode="numeric" />
            </BField>
          </>
        )}
        <FormError message={error} />
        <FormButtons busy={busy} onClose={onClose} />
      </form>
    </SlideOver>
  );
}
