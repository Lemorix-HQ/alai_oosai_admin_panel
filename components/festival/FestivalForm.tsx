"use client";

import { useState } from "react";
import SlideOver from "@/components/ui/SlideOver";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import StatusPill from "@/components/ui/StatusPill";
import { Select, TamilTextInput, TextInput } from "@/components/ui/Field";
import Bi from "@/components/liturgy/Bi";
import { BField, FormButtons, FormError, NOT_TAMIL, TAMIL_RE, TIME_RE } from "@/components/liturgy/shared";
import { useSubstations } from "@/hooks/useStructure";
import { useCancelFestival, useConfirmFestival, useCreateFestival, useNextYearFestival, useUpdateFestival } from "@/hooks/useFestivals";
import type { FestivalPayload } from "@/actions/festival.actions";
import type { Festival, OverlapRow } from "@/src/types/festival";
import DayRows, { blankDay, draftOf, type DayDraft } from "./DayRows";
import OverlapWarning from "./OverlapWarning";
import { STATUS_LABEL } from "./status";
import { bookedMessage, isBookedRefusal } from "./bookedMessage";

type Pending = { rows: OverlapRow[]; run: () => Promise<void> };

/** Create or edit one festival. `festival` null creates; a held or cancelled festival opens read-only. */
export default function FestivalForm({
  festival, canManage, onClose, onHistory,
}: { festival: Festival | null; canManage: boolean; onClose: () => void; onHistory: (seriesId: string) => void }) {
  return <Inner key={festival?._id ?? "new"} festival={festival} canManage={canManage} onClose={onClose} onHistory={onHistory} />;
}

function Inner({ festival, canManage, onClose, onHistory }: { festival: Festival | null; canManage: boolean; onClose: () => void; onHistory: (seriesId: string) => void }) {
  const create = useCreateFestival();
  const update = useUpdateFestival();
  const confirm = useConfirmFestival();
  const cancel = useCancelFestival();
  const nextYear = useNextYearFestival();
  const { data: subRes } = useSubstations();
  const substations = (subRes?.data ?? []).filter((s) => s.status === "active");

  const editing = !!festival;
  const status = festival?.status;
  const readOnly = !canManage || status === "held" || status === "cancelled";

  const [place, setPlace] = useState(festival?.substation_id ?? "");
  const [nameTa, setNameTa] = useState(festival?.name_ta ?? "");
  const [nameEn, setNameEn] = useState(festival?.name_en ?? "");
  const [repeat, setRepeat] = useState<"yearly_date" | "yearly_nth">(festival?.repeat.type ?? "yearly_date");
  const [stop, setStop] = useState(festival?.stop_repeat ?? false);
  const [days, setDays] = useState<DayDraft[]>(festival ? festival.days.map(draftOf) : [blankDay("kodi_etram")]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  // Set when a novena Mass has intentions booked: the second "Cancel anyway" carries confirm.
  const [forceCancel, setForceCancel] = useState(false);
  const busy = create.isPending || update.isPending || confirm.isPending || cancel.isPending || nextYear.isPending;

  function payload(): FestivalPayload {
    return {
      substation_id: place || null,
      name_ta: nameTa.trim(), name_en: nameEn.trim() || undefined,
      repeat_kind: repeat, stop_repeat: stop,
      days: days.map((d) => ({
        ...(d._id ? { _id: d._id } : {}),
        date: d.date, ceremony: d.ceremony, time: d.time.trim() || undefined,
        notes_ta: d.notes_ta.trim() || undefined, notes_en: d.notes_en.trim() || undefined,
        ...(d.ceremony === "nava_naal_thirupali"
          ? { title_ta: d.title_ta.trim() || undefined, title_en: d.title_en.trim() || undefined, accepts_intentions: d.accepts_intentions }
          : {}),
      })),
    };
  }

  /** Runs one mutation; a 409 that carries an overlap list opens the warning, and accepting re-runs it with confirm. */
  async function withOverlap(run: (confirmed: boolean) => Promise<{ success: boolean; message: string; overlaps?: unknown[] }>, after?: () => void) {
    setError(null);
    const res = await run(false);
    if (res.success) { after?.(); return; }
    if (res.overlaps?.length) {
      setPending({
        rows: res.overlaps as OverlapRow[],
        run: async () => {
          const again = await run(true);
          setPending(null);
          if (again.success) after?.(); else setError(again.message);
        },
      });
      return;
    }
    setError(res.message);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!nameTa.trim()) errs.name_ta = "பெயர் தேவை / Name is required";
    else if (!TAMIL_RE.test(nameTa)) errs.name_ta = NOT_TAMIL;
    if (!days.length) errs.days = "குறைந்தது ஒரு நாள் தேவை / Add at least one day";
    days.forEach((d, i) => {
      if (!d.date) errs[`day${i}.date`] = "தேதி தேவை / Date";
      if (d.time.trim() && !TIME_RE.test(d.time.trim())) errs[`day${i}.time`] = "HH:mm";
      if (d.ceremony === "nava_naal_thirupali" && !d.time.trim()) errs[`day${i}.time`] = "நேரம் தேவை / Time is required for a Mass";
      if (d.ceremony === "nava_naal_thirupali" && d.title_ta.trim() && !TAMIL_RE.test(d.title_ta)) errs[`day${i}.title_ta`] = NOT_TAMIL;
    });
    setErrors(errs);
    if (Object.keys(errs).length) return;
    if (!festival) {
      await withOverlap(async () => create.mutateAsync(payload()), onClose);
    } else {
      await withOverlap((confirmed) => update.mutateAsync({ id: festival._id, payload: { ...payload(), ...(confirmed ? { confirm: true } : {}) } }), onClose);
    }
  }

  // Confirm puts the SAVED days on the calendar, so it waits until the form has nothing unsaved.
  const [savedJson] = useState(() => JSON.stringify(payload()));
  const dirty = JSON.stringify(payload()) !== savedJson;

  const s = status ? STATUS_LABEL[status] : null;
  async function doCancel() {
    setError(null);
    const res = await cancel.mutateAsync({ id: festival!._id, confirm: forceCancel });
    if (res.success) { onClose(); return; }
    if (isBookedRefusal(res.message)) { setError(bookedMessage(res.message)); setForceCancel(true); }
    else setError(res.message);
  }
  const act = (run: () => Promise<{ success: boolean; message: string }>) => async () => {
    setError(null);
    const res = await run();
    if (res.success) onClose(); else setError(res.message);
  };

  return (
    <SlideOver open title={festival ? "திருவிழா / Festival" : "புதிய திருவிழா / New festival"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {s && (
          <div className="flex items-center gap-2 flex-wrap">
            <StatusPill label={`${s.ta} / ${s.en}`} tone={s.tone} />
            <span className="text-sm font-bold">{festival!.year}</span>
            <button type="button" onClick={() => onHistory(festival!.series_id)} className="ml-auto text-xs font-semibold underline" style={{ color: "var(--primary)" }}>
              <Bi ta="ஆண்டு வரலாறு" en="History by year" />
            </button>
          </div>
        )}
        <BField ta="ஆலயம்" en="Church">
          <Select value={place} onChange={(e) => setPlace(e.target.value)} disabled={readOnly}>
            <option value="">பங்குக் கோயில் / Main church</option>
            {place && !substations.some((x) => x._id === place) && <option value={place}>(தற்போதைய ஆலயம் / current church)</option>}
            {substations.map((x) => <option key={x._id} value={x._id}>{x.name_ta || x.name}</option>)}
          </Select>
        </BField>
        <BField ta="பெயர் (தமிழ்)" en="Name in Tamil" required lang="tamil" error={errors.name_ta}>
          <TamilTextInput value={nameTa} onChange={(e) => setNameTa(e.target.value)} disabled={readOnly} />
        </BField>
        <BField ta="ஆங்கிலப் பெயர்" en="Name in English" lang="english">
          <TextInput value={nameEn} onChange={(e) => setNameEn(e.target.value)} disabled={readOnly} />
        </BField>
        <BField ta="ஆண்டுதோறும்" en="Repeats">
          <Select value={repeat} onChange={(e) => setRepeat(e.target.value as "yearly_date" | "yearly_nth")} disabled={readOnly}>
            <option value="yearly_date">ஆண்டுதோறும் இதே தேதி / Every year on this date</option>
            <option value="yearly_nth">ஆண்டுதோறும் இதே கிழமை / Every year on this weekday of the month</option>
          </Select>
        </BField>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={stop} onChange={(e) => setStop(e.target.checked)} disabled={readOnly} />
          <span>அடுத்த ஆண்டு வரைவு வேண்டாம் <span className="text-[11px] text-on-surface-variant">/ Do not make next year&apos;s draft</span></span>
        </label>
        <BField ta="நாட்கள்" en="Days" required error={errors.days}>
          <DayRows
            days={days} onChange={setDays} errors={errors} readOnly={readOnly}
            festivalId={status === "confirmed" || status === "held" ? festival!._id : undefined}
            saved={festival?.days}
          />
        </BField>
        <FormError message={error} />
        {readOnly ? (
          <div className="flex justify-end"><button type="button" onClick={onClose} className="px-4 py-2.5 rounded-lg border bg-surface-container-lowest text-sm font-medium" style={{ borderColor: "var(--outline-variant)" }}><Bi ta="மூடு" en="Close" /></button></div>
        ) : (
          <FormButtons busy={busy} onClose={onClose} />
        )}
        {canManage && editing && (
          <div className="flex flex-wrap gap-2 pt-3 border-t" style={{ borderColor: "var(--outline-variant)" }}>
            {status === "draft" && (
              <>
                <button type="button" disabled={busy || dirty} onClick={() => withOverlap((c) => confirm.mutateAsync({ id: festival!._id, confirm: c }), onClose)} className="px-4 py-2 rounded-lg text-sm font-bold disabled:opacity-50" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
                  <Bi ta="உறுதி செய்" en="Confirm onto the calendar" />
                </button>
                {dirty && <p className="w-full text-xs" style={{ color: "var(--on-warning-container)" }}>சேமிக்காத மாற்றங்கள் உள்ளன — முதலில் சேமிக்கவும். / You have unsaved changes — save first, then confirm.</p>}
              </>
            )}
            {(status === "draft" || status === "confirmed") && (
              <ConfirmDialog
                trigger={<span className="px-4 py-2 rounded-lg border text-sm font-semibold inline-block" style={{ borderColor: "color-mix(in srgb, var(--error) 45%, transparent)", color: "var(--on-error-container)" }}>{forceCancel ? <Bi ta="ஆயினும் ரத்து செய்" en="Cancel anyway" /> : <Bi ta="திருவிழாவை ரத்து செய்" en="Cancel festival" />}</span>}
                title="திருவிழாவை ரத்து செய்யவா? / Cancel this festival?"
                message={forceCancel ? (error ?? "") : "நாட்காட்டியிலிருந்து நாட்கள் நீக்கப்பட்டு, மாற்றப்பட்ட பதிவுகள் திரும்பும். / Its days leave the calendar and any entries it replaced come back."}
                confirmLabel="ரத்து செய் / Cancel festival"
                onConfirm={doCancel}
              />
            )}
            {status !== "draft" && (
              <button type="button" disabled={busy} onClick={act(() => nextYear.mutateAsync(festival!._id))} className="px-4 py-2 rounded-lg border bg-surface-container-lowest text-sm font-semibold" style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}>
                <Bi ta="அடுத்த ஆண்டு வரைவு" en="Make next year's draft" />
              </button>
            )}
          </div>
        )}
      </form>
      {pending && <OverlapWarning rows={pending.rows} busy={busy} onAccept={pending.run} onCancel={() => setPending(null)} />}
    </SlideOver>
  );
}
