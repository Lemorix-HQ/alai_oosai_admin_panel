"use client";

import { useState } from "react";
import SlideOver from "@/components/ui/SlideOver";
import { DateInput, Select, TamilTextInput, TextInput } from "@/components/ui/Field";
import { useCreateMassRule } from "@/hooks/useLiturgy";
import { useChurches } from "@/hooks/useChurches";
import type { MassRulePayload } from "@/actions/liturgy.actions";
import type { RulePattern } from "@/src/types/liturgy";
import { BField, FormButtons, FormError, NOT_TAMIL, TAMIL_RE, WEEKDAYS_EN, WEEKDAYS_TA, WEEKS_OF_MONTH } from "./shared";

type Repeat = RulePattern["type"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** A new "intentions" rule: which Masses, how often, and whether intentions are closed or opened. */
export default function RuleForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return <Inner onClose={onClose} />;
}

function Inner({ onClose }: { onClose: () => void }) {
  const create = useCreateMassRule();
  const churches = (useChurches().data?.data ?? []).filter((c) => c.status === "active");
  const [effect, setEffect] = useState<"close" | "open">("close");
  const [church, setChurch] = useState("all"); // all | main | <substation id>
  const [nth, setNth] = useState("");
  const [repeat, setRepeat] = useState<Repeat>("weekly");
  const [weekday, setWeekday] = useState("0");
  const [week, setWeek] = useState("1");
  const [month, setMonth] = useState("1");
  const [day, setDay] = useState("1");
  const [date, setDate] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [reasonTa, setReasonTa] = useState("");
  const [reasonEn, setReasonEn] = useState("");
  const [action, setAction] = useState<"keep" | "cancel">("keep");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  function pattern(): RulePattern {
    const wd = Number(weekday);
    switch (repeat) {
      case "weekly": return { type: "weekly", weekday: wd };
      case "monthly": return { type: "monthly", weekday: wd, week_of_month: Number(week) };
      case "yearly_date": return { type: "yearly_date", month: Number(month), day: Number(day) };
      case "yearly_nth": return { type: "yearly_nth", month: Number(month), weekday: wd, week_of_month: Number(week) };
      default: return { type: "once", date };
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!TAMIL_RE.test(reasonTa)) errs.reason_ta = NOT_TAMIL;
    if (nth.trim() !== "" && (!Number.isInteger(Number(nth)) || Number(nth) < 1)) errs.nth = "1 அல்லது அதற்கு மேல் / 1 or more";
    if (repeat === "once" && !date) errs.date = "தேதி தேவை / Choose a date";
    if (repeat === "yearly_date" && (Number(day) < 1 || Number(day) > 31)) errs.day = "1-31";
    if (from && to && to < from) errs.to = "முடிவு தேதி முன்னதாக உள்ளது / Ends before it starts";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setError(null);
    const payload: MassRulePayload = {
      kind: "intentions",
      selector: {
        church_scope: church === "all" ? "all" : "one",
        substation_id: church === "all" || church === "main" ? null : church,
        mass_ordinal: nth.trim() ? Number(nth) : null,
      },
      pattern: pattern(),
      starts_on: from || null,
      ends_on: to || null,
      accepts_intentions: effect === "open",
      reason_ta: reasonTa.trim(),
      reason_en: reasonEn.trim() || undefined,
      bookings_action: action,
    };
    let res = await create.mutateAsync(payload);
    // Booked Masses are affected: the server names how many and asks first.
    if (!res.success && /intentions are booked/i.test(res.message ?? "") && window.confirm(res.message)) {
      res = await create.mutateAsync({ ...payload, confirm: true });
    }
    if (res.success) onClose();
    else setError(res.message || "சேமிக்க இயலவில்லை / Could not save");
  }

  const needsWeekday = repeat === "weekly" || repeat === "monthly" || repeat === "yearly_nth";
  const needsWeek = repeat === "monthly" || repeat === "yearly_nth";
  const needsMonth = repeat === "yearly_date" || repeat === "yearly_nth";

  return (
    <SlideOver open title="புதிய விதி / New rule" description="எந்தத் திருப்பலிகளில் கருத்து ஏற்கப்படாது? / Which Masses do not take intentions?" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <BField ta="விளைவு" en="Effect">
          <Select value={effect} onChange={(e) => setEffect(e.target.value as "close" | "open")}>
            <option value="close">கருத்து ஏற்கப்படாது / No intentions</option>
            <option value="open">கருத்து ஏற்கப்படும் / Intentions taken (overrides a general rule)</option>
          </Select>
        </BField>

        <BField ta="ஆலயம்" en="Church">
          <Select value={church} onChange={(e) => setChurch(e.target.value)}>
            <option value="all">அனைத்து ஆலயங்கள் / All churches</option>
            <option value="main">பங்கு ஆலயம் / Main church</option>
            {churches.filter((c) => c.id).map((c) => <option key={c.id} value={c.id!}>{c.name_ta}</option>)}
          </Select>
        </BField>

        <BField ta="நாளின் எத்தனையாவது திருப்பலி" en="Which Mass of the day (blank = every Mass)" error={errors.nth} hint="உதா: 2 = இரண்டாம் திருப்பலி / e.g. 2 = the second Mass">
          <TextInput value={nth} onChange={(e) => setNth(e.target.value)} inputMode="numeric" />
        </BField>

        <BField ta="எப்போது" en="How often">
          <Select value={repeat} onChange={(e) => setRepeat(e.target.value as Repeat)}>
            <option value="weekly">வாரந்தோறும் / Every week</option>
            <option value="monthly">மாதந்தோறும் (எ.கா. முதல் சனி) / Every month (e.g. first Saturday)</option>
            <option value="yearly_date">ஆண்டுதோறும் ஒரு தேதி / Every year on a date</option>
            <option value="yearly_nth">ஆண்டுதோறும் (எ.கா. ஆகஸ்ட் 2-ஆம் ஞாயிறு) / Every year on the nth weekday of a month</option>
            <option value="once">ஒரு நாள் மட்டும் / One day only</option>
          </Select>
        </BField>

        {needsWeek && (
          <BField ta="மாதத்தின் வாரம்" en="Week of the month">
            <Select value={week} onChange={(e) => setWeek(e.target.value)}>
              {WEEKS_OF_MONTH.map((w) => <option key={w.value} value={w.value}>{w.ta} / {w.en}</option>)}
            </Select>
          </BField>
        )}
        {needsWeekday && (
          <BField ta="கிழமை" en="Weekday">
            <Select value={weekday} onChange={(e) => setWeekday(e.target.value)}>
              {WEEKDAYS_TA.map((ta, i) => <option key={i} value={i}>{ta} / {WEEKDAYS_EN[i]}</option>)}
            </Select>
          </BField>
        )}
        {needsMonth && (
          <BField ta="மாதம்" en="Month">
            <Select value={month} onChange={(e) => setMonth(e.target.value)}>
              {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </Select>
          </BField>
        )}
        {repeat === "yearly_date" && (
          <BField ta="நாள்" en="Day of the month" error={errors.day}>
            <TextInput value={day} onChange={(e) => setDay(e.target.value)} inputMode="numeric" />
          </BField>
        )}
        {repeat === "once" && (
          <BField ta="தேதி" en="Date" required error={errors.date}>
            <DateInput value={date} onValueChange={setDate} />
          </BField>
        )}

        {repeat !== "once" && (
          <div className="grid grid-cols-2 gap-3">
            <BField ta="இந்தத் தேதி முதல் (விருப்பம்)" en="From (optional)">
              <DateInput value={from} onValueChange={setFrom} />
            </BField>
            <BField ta="இந்தத் தேதி வரை (விருப்பம்)" en="Until (optional)" error={errors.to}>
              <DateInput value={to} onValueChange={setTo} />
            </BField>
          </div>
        )}

        <BField ta="காரணம்" en="Reason shown to parishioners" required lang="tamil" error={errors.reason_ta}>
          <TamilTextInput value={reasonTa} onChange={(e) => setReasonTa(e.target.value)} placeholder="முதல் சனி — கருத்து இல்லை" />
        </BField>
        <BField ta="ஆங்கிலக் காரணம்" en="Reason in English" lang="english">
          <TextInput value={reasonEn} onChange={(e) => setReasonEn(e.target.value)} placeholder="First Saturday — no intentions" />
        </BField>

        {effect === "close" && (
          <BField ta="ஏற்கனவே பதிவான கருத்துகள்" en="Intentions already booked on these Masses">
            <Select value={action} onChange={(e) => setAction(e.target.value as "keep" | "cancel")}>
              <option value="keep">அப்படியே வைக்கவும் / Keep them</option>
              <option value="cancel">ரத்து செய்து பணம் திருப்பவும் / Cancel them (refund due)</option>
            </Select>
          </BField>
        )}

        <FormError message={error} />
        <FormButtons busy={create.isPending} onClose={onClose} />
      </form>
    </SlideOver>
  );
}
