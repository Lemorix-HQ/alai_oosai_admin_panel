"use client";

import { useState } from "react";
import PageShell from "@/components/ui/PageShell";
import EmptyState from "@/components/ui/EmptyState";
import DateInput from "@/components/ui/DateInput";
import Bi from "@/components/liturgy/Bi";
import ReportTables from "@/components/liturgy/ReportTables";
import RefundDueList from "@/components/liturgy/RefundDueList";
import { BField, FormError } from "@/components/liturgy/shared";
import { useIntentionReport } from "@/hooks/useLiturgy";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import { formatPaise } from "@/lib/utils";

const pad = (n: number) => String(n).padStart(2, "0");
const MS_DAY = 86_400_000;

export default function MassIntentionReportPage() {
  const { can } = useSession();
  const now = new Date();
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const [from, setFrom] = useState(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`);
  const [to, setTo] = useState(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(last)}`);
  const allowed = can(P.liturgy.manage);

  // The API takes at most 366 days; say so here instead of showing its 400.
  const days = from && to ? Math.round((Date.parse(to) - Date.parse(from)) / MS_DAY) + 1 : 0;
  const badDays = !Number.isFinite(days);
  const rangeError = !from || !to ? null : badDays ? "தேதி சரியில்லை / Not a valid date" : days < 1 ? "முடிவு தேதி தொடக்கத்திற்குப் பின் இருக்க வேண்டும் / End must not be before start" : days > 366 ? "அதிகபட்சம் 366 நாள்கள் / At most 366 days" : null;
  const ready = Boolean(from && to) && !rangeError;
  const { data: res, isLoading } = useIntentionReport(allowed && ready ? from : undefined, allowed && ready ? to : undefined);
  const report = res?.data;

  if (!allowed) {
    return (
      <PageShell title="அறிக்கை / Report">
        <div className="bg-surface-container-lowest rounded-xl border" style={{ borderColor: "var(--outline-variant)" }}>
          <EmptyState icon="lock" title="அனுமதி இல்லை / You do not have permission" description="இந்தப் பக்கத்தைப் பார்க்க அனுமதி இல்லை. / You are not allowed to view this page." />
        </div>
      </PageShell>
    );
  }

  const tiles = report ? [
    { ta: "பதிவுகள்", en: "Bookings", v: String(report.totals.bookings) },
    { ta: "பெயர்கள்", en: "Names", v: String(report.totals.names) },
    { ta: "தொகை", en: "Amount", v: formatPaise(report.totals.amount) },
  ] : [];

  return (
    <PageShell
      title="அறிக்கை / Report"
      subtitle="தேதி வரம்பிலான பதிவுகள் / Mass intention bookings in a date range"
      breadcrumb={[{ href: "/mass-intentions", label: "திருப்பலி கருத்துகள் / Mass intentions" }, { label: "அறிக்கை / Report" }]}
    >
      <div className="flex flex-wrap gap-4 mb-4 items-start">
        <BField ta="தொடக்கம்" en="From">
          <DateInput value={from} onValueChange={setFrom} className="px-3 py-2 rounded-lg border bg-surface-container-lowest text-sm" />
        </BField>
        <BField ta="முடிவு" en="To">
          <DateInput value={to} onValueChange={setTo} className="px-3 py-2 rounded-lg border bg-surface-container-lowest text-sm" />
        </BField>
      </div>
      <FormError message={rangeError} />
      {isLoading && <p className="text-sm text-on-surface-variant mt-3">…</p>}
      {res && !res.success && <FormError message={res.message ?? "அறிக்கை ஏற்ற முடியவில்லை / Could not load the report"} />}
      {report && (
        <div className="space-y-4 mt-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {tiles.map((t) => (
              <div key={t.en} className="bg-surface-container-lowest rounded-xl border p-4" style={{ borderColor: "var(--outline-variant)" }}>
                <p className="text-xs font-bold text-on-surface-variant"><Bi ta={t.ta} en={t.en} /></p>
                <p className="text-3xl font-black mt-1" style={{ color: "var(--primary)" }}>{t.v}</p>
              </div>
            ))}
          </div>
          <ReportTables totals={report.totals} by_source={report.by_source} by_template={report.by_template} by_reason={report.by_reason} by_day={report.by_day} />
          <div className="rounded-xl border p-4 text-sm" style={{ borderColor: "color-mix(in srgb, var(--error) 40%, transparent)", backgroundColor: "var(--error-container)", color: "var(--on-error-container)" }}>
            <p className="font-bold"><Bi ta="ரத்து செய்யப்பட்டவை (மேலே சேர்க்கப்படவில்லை)" en="Cancelled (not included above)" /></p>
            <p className="mt-1">{report.cancelled.bookings} · {formatPaise(report.cancelled.amount)}</p>
          </div>
          <RefundDueList />
        </div>
      )}
    </PageShell>
  );
}
