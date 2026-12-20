"use client";

import { useChurches } from "@/hooks/useChurches";
import { useState } from "react";
import SlideOver from "@/components/ui/SlideOver";
import { DateInput, Select, TamilTextInput, TextInput } from "@/components/ui/Field";
import { useCreateSlotException, useMassSlots, useUpdateSlotException } from "@/hooks/useLiturgy";
import type { MassSlotException } from "@/src/types/liturgy";
import { BField, FormButtons, FormError, NOT_TAMIL, TAMIL_RE, TIME_RE, WEEKDAYS_EN, WEEKDAYS_TA, optEdit, optInt, weekdayOf } from "./shared";

/** One-off change to the timetable: an extra Mass, or a regular Mass cancelled for a date. */
export default function ExceptionForm({
  open, exception, onClose,
}: { open: boolean; exception: MassSlotException | null; onClose: () => void }) {
  if (!open) return null;
  return <Inner key={exception?._id ?? "new"} exception={exception} onClose={onClose} />;
}

function Inner({ exception, onClose }: { exception: MassSlotException | null; onClose: () => void }) {
  const create = useCreateSlotException();
  const update = useUpdateSlotException();
  const { data: slotsRes } = useMassSlots();
  const editing = !!exception;
  const [kind, setKind] = useState<"extra" | "cancelled">(exception?.kind ?? "extra");
  const [date, setDate] = useState(exception?.date?.slice(0, 10) ?? "");
  const [slotId, setSlotId] = useState(exception?.slot_id ?? "");
  const [time, setTime] = useState(exception?.time ?? "");
  const [nameTa, setNameTa] = useState(exception?.name_ta ?? "");
  const [nameEn, setNameEn] = useState(exception?.name_en ?? "");
  const [accepts, setAccepts] = useState(exception?.accepts_intentions ?? true);
  const [rowType, setRowType] = useState<"mass" | "service">(exception?.row_type ?? "mass");
  const [church, setChurch] = useState(exception?.substation_id ?? "");
  const churches = (useChurches().data?.data ?? []).filter((c) => c.id && c.status === "active");
  const [maxNames, setMaxNames] = useState(exception?.max_names != null ? String(exception.max_names) : "");
  const [noteTa, setNoteTa] = useState(exception?.note_ta ?? "");
  const [noteEn, setNoteEn] = useState(exception?.note_en ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const busy = create.isPending || update.isPending;

  const wd = weekdayOf(date);
  const lockDate = editing && kind === "cancelled";
  function changeDate(v: string) {
    setDate(v);
    // A Mass chosen for another weekday would cancel nothing.
    setSlotId("");
  }
  const daySlots = (slotsRes?.data ?? []).filter((s) => s.weekday === wd && (s.is_active || s._id === slotId));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!date) errs.date = "தேதி தேவை / Date required";
    if (kind === "extra") {
      if (!TIME_RE.test(time.trim())) errs.time = "24 மணி HH:mm / 24-hour HH:mm";
      if (!TAMIL_RE.test(nameTa)) errs.name_ta = NOT_TAMIL;
    } else if (!slotId) errs.slot = "திருப்பலியைத் தேர்ந்தெடுக்கவும் / Choose the Mass to cancel";
    else {
      const chosen = (slotsRes?.data ?? []).find((s) => s._id === slotId);
      if (chosen && chosen.weekday !== wd) errs.slot = "இந்தத் திருப்பலி அந்த நாளில் இல்லை / This Mass is not held on that weekday";
    }
    if (noteTa.trim() && !TAMIL_RE.test(noteTa)) errs.note_ta = NOT_TAMIL;
    if (maxNames.trim() !== "" && (!Number.isInteger(Number(maxNames)) || Number(maxNames) < 1)) errs.max = "1 அல்லது அதற்கு மேல் / 1 or more";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setError(null);

    const notes = { note_ta: optEdit(noteTa, editing), note_en: optEdit(noteEn, editing) };
    let res;
    if (exception) {
      res = await update.mutateAsync({
        id: exception._id,
        payload: kind === "extra"
          ? { date, time: time.trim(), name_ta: nameTa.trim(), name_en: optEdit(nameEn, editing), accepts_intentions: rowType === "service" ? false : accepts, max_names: optInt(maxNames), row_type: rowType, substation_id: church || null, ...notes }
          : { date, ...notes },
      });
    } else {
      const body = kind === "extra"
        ? { date, kind, time: time.trim(), name_ta: nameTa.trim(), name_en: optEdit(nameEn, editing), accepts_intentions: rowType === "service" ? false : accepts, max_names: optInt(maxNames), row_type: rowType, substation_id: church || null, ...notes }
        : { date, kind, slot_id: slotId, ...notes };
      res = await create.mutateAsync(body);
      // A booked Mass: the server names how many intentions are on it and asks to confirm.
      if (!res.success && /intentions are booked/i.test(res.message ?? "") && window.confirm(res.message)) {
        res = await create.mutateAsync({ ...body, confirm: true });
      }
    }
    if (res.success) onClose();
    else setError(res.message || "சேமிக்க இயலவில்லை / Could not save");
  }

  return (
    <SlideOver open title={editing ? "விதிவிலக்கு திருத்து / Edit exception" : "தேதி விதிவிலக்கு / Date exception"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <BField ta="வகை" en="Kind">
          <Select value={kind} disabled={editing} onChange={(e) => setKind(e.target.value as "extra" | "cancelled")}>
            <option value="extra">கூடுதல் திருப்பலி / Extra Mass</option>
            <option value="cancelled">ரத்து செய்யப்பட்டது / Cancelled</option>
          </Select>
        </BField>
        <BField ta="தேதி" en="Date" required error={errors.date}>
          <DateInput value={date} onValueChange={changeDate} disabled={lockDate} />
        </BField>

        {kind === "cancelled" ? (
          <BField
            ta="ரத்து செய்யும் திருப்பலி" en="Mass to cancel" required error={errors.slot}
            hint={wd !== null ? `${WEEKDAYS_TA[wd]} / ${WEEKDAYS_EN[wd]}` : "முதலில் தேதியைத் தேர்ந்தெடுக்கவும் / Pick a date first"}
          >
            <Select value={slotId} disabled={editing} onChange={(e) => setSlotId(e.target.value)}>
              <option value="">—</option>
              {daySlots.map((s) => <option key={s._id} value={s._id}>{s.time} · {s.name_ta}</option>)}
            </Select>
          </BField>
        ) : (
          <>
            <BField ta="நேரம்" en="Time (24-hour)" required error={errors.time}>
              <TextInput value={time} onChange={(e) => setTime(e.target.value)} placeholder="18:00" maxLength={5} pattern="([01][0-9]|2[0-3]):[0-5][0-9]" inputMode="numeric" />
            </BField>
            <div className="grid grid-cols-2 gap-3">
              <BField ta="வகை" en="Type">
                <Select value={rowType} onChange={(e) => setRowType(e.target.value as "mass" | "service")}>
                  <option value="mass">திருப்பலி / Mass</option>
                  <option value="service">வழிபாடு / Service</option>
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
              <TamilTextInput value={nameTa} onChange={(e) => setNameTa(e.target.value)} />
            </BField>
            <BField ta="ஆங்கிலப் பெயர்" en="Name in English" lang="english">
              <TextInput value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
            </BField>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={accepts} onChange={(e) => setAccepts(e.target.checked)} />
              <span>கருத்துகள் ஏற்கும் <span className="text-[11px] text-on-surface-variant">/ Accepts intentions</span></span>
            </label>
            <BField ta="அதிகபட்ச பெயர்கள்" en="Max names (blank = no limit)" error={errors.max}>
              <TextInput value={maxNames} onChange={(e) => setMaxNames(e.target.value)} inputMode="numeric" />
            </BField>
          </>
        )}

        <BField ta="குறிப்பு" en="Note in Tamil" lang="tamil" error={errors.note_ta}>
          <TamilTextInput value={noteTa} onChange={(e) => setNoteTa(e.target.value)} />
        </BField>
        <BField ta="ஆங்கிலக் குறிப்பு" en="Note in English" lang="english">
          <TextInput value={noteEn} onChange={(e) => setNoteEn(e.target.value)} />
        </BField>
        <FormError message={error} />
        <FormButtons busy={busy} onClose={onClose} />
      </form>
    </SlideOver>
  );
}
