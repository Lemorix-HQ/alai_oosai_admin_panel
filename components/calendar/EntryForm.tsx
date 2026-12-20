"use client";

import { useState } from "react";
import SlideOver from "@/components/ui/SlideOver";
import { DateInput, Select, TamilTextArea, TamilTextInput, TextArea, TextInput } from "@/components/ui/Field";
import { useSubstations } from "@/hooks/useStructure";
import { useCreateCalendarEntry, useUpdateCalendarEntry } from "@/hooks/useParishCalendar";
import { useMassRules, usePreviewMassRule } from "@/hooks/useLiturgy";
import ClashDialog from "@/components/liturgy/ClashDialog";
import type { CalendarEntryPayload } from "@/actions/calendar.actions";
import type { ClashChoice, RulePreview } from "@/src/types/liturgy";
import type { CalendarEntry } from "@/src/types/calendar";
import { BField, FormButtons, FormError, NOT_TAMIL, TAMIL_RE, TIME_RE, optEdit } from "@/components/liturgy/shared";
import BannsFields, { bannsValuesOf, partnerPayload, validateBanns, validateReadingDates, type BannsValues } from "./BannsFields";
import { formatDate, todayIST } from "@/lib/utils";
import { CATEGORIES, bannsSundays } from "./categories";
import MassChangeFields, { NO_MASS_CHANGE, massChangePayload, massChangeValuesOf, previewRuleOf, validateMassChange, type MassChangeValues } from "./MassChangeFields";

/** What a NEW entry shows in the app by default: parishioner-facing kinds yes, internal ones no. */
const HIDDEN_BY_DEFAULT = new Set(["funeral", "council", "office"]);
const showByDefault = (category: string) => !HIDDEN_BY_DEFAULT.has(category);

/** Create or edit one calendar entry. `entry` null means create on `defaultDate`. */
export default function EntryForm({
  entry, defaultDate, onClose,
}: { entry: CalendarEntry | null; defaultDate: string; onClose: () => void }) {
  return <Inner key={entry?._id ?? `new-${defaultDate}`} entry={entry} defaultDate={defaultDate} onClose={onClose} />;
}

function Inner({ entry, defaultDate, onClose }: { entry: CalendarEntry | null; defaultDate: string; onClose: () => void }) {
  const create = useCreateCalendarEntry();
  const update = useUpdateCalendarEntry();
  const { data: subRes } = useSubstations();
  const substations = (subRes?.data ?? []).filter((s) => s.status === "active");
  const subsLoaded = Boolean(subRes?.success);
  const editing = !!entry;
  const isBannsRow = entry?.category === "banns";

  const [category, setCategory] = useState<string>(entry?.category ?? "general");
  // A banns row sits on its reading Sunday; the form edits the wedding day, which the server keeps in banns.wedding_date.
  const [date, setDate] = useState(isBannsRow ? entry?.banns?.wedding_date ?? "" : entry?.date ?? defaultDate);
  const [endDate, setEndDate] = useState(entry?.end_date ?? "");
  const [time, setTime] = useState(entry?.time ?? "");
  const [place, setPlace] = useState(entry?.substation_id ?? "");
  const [titleTa, setTitleTa] = useState(entry?.title_ta ?? "");
  const [titleEn, setTitleEn] = useState(entry?.title_en ?? "");
  const [detailsTa, setDetailsTa] = useState(entry?.details_ta ?? "");
  const [detailsEn, setDetailsEn] = useState(entry?.details_en ?? "");
  const [announce, setAnnounce] = useState(entry?.announce_on_sunday ?? true);
  const [showInApp, setShowInApp] = useState(entry?.show_in_app ?? showByDefault(entry?.category ?? "general"));
  const [showTouched, setShowTouched] = useState(false);
  const [banns, setBanns] = useState<BannsValues>(() => bannsValuesOf(entry?.banns));
  // The reading dates follow the wedding date until the office edits one. Only a set the office chose
  // (`reading_dates_custom`) counts as touched: a saved default set keeps following the wedding date.
  const [readingDates, setReadingDates] = useState<string[]>(() => {
    const saved = entry?.banns?.reading_dates;
    return saved && saved.length ? saved : bannsSundays(isBannsRow ? entry?.banns?.wedding_date ?? "" : "");
  });
  const [readingsTouched, setReadingsTouched] = useState(entry?.banns?.reading_dates_custom === true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const busy = create.isPending || update.isPending;
  const isBanns = category === "banns";

  // The Mass this entry changes, if any: read from the rule the entry made, so editing shows what is in force.
  const rules = useMassRules().data?.data;
  const ownRule = entry ? rules?.find((r) => r.calendar_entry_id === entry._id && r.kind === "change" && r.is_active && !r.change?.drop_only) : undefined;
  const [mc, setMc] = useState<MassChangeValues | null>(null);
  const mcValues = mc ?? (ownRule ? massChangeValuesOf(ownRule, false) : NO_MASS_CHANGE);
  const preview = usePreviewMassRule();
  const [clashes, setClashes] = useState<RulePreview["clashes"] | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!date) errs.date = "தேதி தேவை / Date is required";
    if (endDate && date && endDate < date) errs.end_date = "முடிவு தேதி முன்னதாக உள்ளது / End is before start";
    if (time.trim() && !TIME_RE.test(time.trim())) errs.time = "24 மணி HH:mm / 24-hour HH:mm";
    if (!TAMIL_RE.test(titleTa)) errs.title_ta = NOT_TAMIL;
    if (!isBanns) Object.assign(errs, validateMassChange(mcValues));
    if (isBanns) {
      Object.assign(errs, validateBanns(banns));
      // Untouched readings are not sent; the server works them out from the wedding date.
      const bad = readingsTouched ? validateReadingDates(readingDates, date) : "";
      if (bad) errs.reading_dates = bad;
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setError(null);

    const wantsMassChange = !isBanns && mcValues.on;
    if (wantsMassChange) {
      const res = await preview.mutateAsync(previewRuleOf(mcValues, date, titleTa.trim(), entry?._id));
      if (!res.success) { setError(res.message || "சரிபார்க்க இயலவில்லை / Could not check the Mass times"); return; }
      if (res.data?.replaced_conflict) {
        setError("இந்தத் திருப்பலியை மாற்றும் மற்றொரு விதி ஏற்கனவே உள்ளது / Another rule already replaces that Mass on the same day. Retire it in Mass settings → Rules first.");
        return;
      }
      if (res.data?.clashes.length) { setClashes(res.data.clashes); return; }
    }
    await save([]);
  }

  /** Writes the entry (and its Mass change). `choices` answer the overlap dialog. */
  async function save(choices: ClashChoice[]) {
    setClashes(null);
    setError(null);
    const payload: CalendarEntryPayload = {
      date,
      end_date: isBanns ? null : endDate || (editing ? null : undefined),
      time: time.trim() ? time.trim() : editing ? null : undefined,
      substation_id: place || (editing ? null : undefined),
      category,
      title_ta: titleTa.trim(),
      title_en: optEdit(titleEn, editing),
      details_ta: optEdit(detailsTa, editing),
      details_en: optEdit(detailsEn, editing),
      announce_on_sunday: announce,
      show_in_app: showInApp,
      ...(isBanns ? {
        banns: {
          groom: partnerPayload(banns.groom),
          bride: partnerPayload(banns.bride),
          wedding_date: date,
          // Untouched: omit the dates so the server works out the suggested Sundays itself (and, on an
          // edit, keeps following the wedding date). Sent: the server stores them as the office's choice.
          ...(readingsTouched ? { reading_dates: [...readingDates].sort() } : {}),
        },
      } : {}),
      // null takes an existing Mass change off; leaving it out keeps it.
      ...(!isBanns && mcValues.on ? { mass_change: { ...massChangePayload(mcValues), clash_choices: choices } } : {}),
      ...(!isBanns && !mcValues.on && ownRule ? { mass_change: null } : {}),
    };
    const send = (p: CalendarEntryPayload) => (entry ? update.mutateAsync({ id: entry._id, payload: p }) : create.mutateAsync(p));
    let res = await send(payload);
    // Booked intentions are affected: the server names how many and asks first.
    if (!res.success && payload.mass_change && /intentions are booked/i.test(res.message ?? "") && window.confirm(res.message)) {
      res = await send({ ...payload, mass_change: { ...payload.mass_change, confirm: true } });
    }
    if (res.success) onClose();
    else setError(res.message || "சேமிக்க இயலவில்லை / Could not save");
  }

  function changeWedding(v: string) {
    setDate(v);
    if (isBanns && !readingsTouched) setReadingDates(bannsSundays(v));
  }
  function changeReadings(d: string[]) {
    setReadingsTouched(true);
    setReadingDates(d);
  }

  function changeCategory(next: string) {
    setCategory(next);
    if (editing) return;
    if (!showTouched) setShowInApp(showByDefault(next));
    // The wedding day must be chosen on purpose, not inherited from the day that was clicked.
    if (next === "banns") { setDate(""); setReadingDates([]); setReadingsTouched(false); }
  }
  const firstReading = isBanns ? [...readingDates].filter(Boolean).sort()[0] : undefined;
  // Chosen dates do not move with the wedding, so a later change can leave one on or after it.
  const readingsMisplaced = isBanns && readingsTouched && Boolean(date) && readingDates.some((d) => d && d >= date);
  const lateBanns = Boolean(firstReading && firstReading < todayIST());

  const check = (label: React.ReactNode, on: boolean, set: (v: boolean) => void) => (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} />
      <span>{label}</span>
    </label>
  );

  return (
    <SlideOver open title={entry ? "பதிவு திருத்து / Edit entry" : "புதிய பதிவு / New entry"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <BField ta="வகை" en="Category" required>
          <Select value={category} onChange={(e) => changeCategory(e.target.value)} disabled={editing && isBannsRow}>
            {CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.ta} / {c.en}</option>)}
          </Select>
        </BField>
        <div className="grid grid-cols-2 gap-3">
          <BField ta={isBanns ? "திருமண நாள்" : "தேதி"} en={isBanns ? "Wedding date" : "Date"} required error={errors.date}>
            <DateInput value={date} onValueChange={changeWedding} />
          </BField>
          {!isBanns && (
            <BField ta="முடிவு தேதி" en="End date (several days)" error={errors.end_date}>
              <DateInput value={endDate} onValueChange={setEndDate} />
            </BField>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <BField ta="நேரம்" en="Time (24-hour)" error={errors.time}>
            <TextInput value={time} onChange={(e) => setTime(e.target.value)} placeholder="18:30" maxLength={5} inputMode="numeric" />
          </BField>
          <BField ta="இடம்" en="Place">
            <Select value={place} onChange={(e) => setPlace(e.target.value)}>
              <option value="">பங்குக் கோயில் / Main church</option>
              {place && !substations.some((s) => s._id === place) && (
                <option value={place}>{subsLoaded ? "(நீக்கப்பட்ட இடம் / retired place)" : "(தற்போதைய இடம் / current place)"}</option>
              )}
              {substations.map((s) => <option key={s._id} value={s._id}>{s.name_ta || s.name}</option>)}
            </Select>
            {subRes && !subsLoaded && (
              <p className="text-[11px] mt-1" style={{ color: "var(--on-warning-container)" }}>துணைக் கோயில்களை ஏற்ற இயலவில்லை / Could not load the substations; only the main church can be chosen.</p>
            )}
          </BField>
        </div>
        <BField ta="தலைப்பு" en="Title in Tamil" required lang="tamil" error={errors.title_ta}>
          <TamilTextInput value={titleTa} onChange={(e) => setTitleTa(e.target.value)} />
        </BField>
        <BField ta="ஆங்கிலத் தலைப்பு" en="Title in English" lang="english">
          <TextInput value={titleEn} onChange={(e) => setTitleEn(e.target.value)} />
        </BField>
        <BField ta="விவரம்" en="Details in Tamil" lang="tamil">
          <TamilTextArea rows={3} value={detailsTa} onChange={(e) => setDetailsTa(e.target.value)} />
        </BField>
        <BField ta="ஆங்கில விவரம்" en="Details in English" lang="english">
          <TextArea rows={2} value={detailsEn} onChange={(e) => setDetailsEn(e.target.value)} />
        </BField>
        {isBanns && <BannsFields values={banns} errors={errors} wedding={date} onChange={setBanns} readingDates={readingDates} onReadingDates={changeReadings} />}
        {readingsMisplaced && (
          <p role="alert" className="text-xs rounded-lg px-3 py-2" style={{ backgroundColor: "var(--warning-container)", color: "var(--on-warning-container)" }}>
            திருமண நாள் மாறியது; தேர்ந்தெடுத்த அறிவிப்பு நாட்களில் சில புதிய திருமண நாளுக்கு முன் இல்லை — அவற்றை மாற்றவும். / The wedding date changed and some of the chosen reading dates are no longer before it — change them.
          </p>
        )}
        {lateBanns && (
          <p role="alert" className="text-xs rounded-lg px-3 py-2" style={{ backgroundColor: "var(--warning-container)", color: "var(--on-warning-container)" }}>
            முதல் அறிவிப்பு ஞாயிறு ({formatDate(firstReading as string)}) கடந்துவிட்டது. / The first reading Sunday ({formatDate(firstReading as string)}) has already passed.
          </p>
        )}
        {!isBanns && <MassChangeFields values={mcValues} errors={errors} onChange={setMc} category={category} />}
        <div className="space-y-2">
          {check(<>ஞாயிறு அறிவிப்பில் <span className="text-[11px] text-on-surface-variant">/ Announce on Sunday</span></>, announce, setAnnounce)}
          {check(<>செயலியில் காட்டு <span className="text-[11px] text-on-surface-variant">/ Show in app</span></>, showInApp, (v) => { setShowTouched(true); setShowInApp(v); })}
        </div>
        <FormError message={error} />
        <FormButtons busy={busy || preview.isPending} onClose={onClose} />
      </form>
      {clashes && <ClashDialog clashes={clashes} busy={busy} onConfirm={save} onCancel={() => setClashes(null)} />}
    </SlideOver>
  );
}
