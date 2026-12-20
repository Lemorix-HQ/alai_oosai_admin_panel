"use client";

import Link from "next/link";
import { useState } from "react";
import SlideOver from "@/components/ui/SlideOver";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { TextArea } from "@/components/ui/Field";
import { formatDate, formatPaise } from "@/lib/utils";
import { useCancelForMass, useClearRefund, useCreateMassRule, useIntentionList, useMarkIntentionsOffered, useUpdateIntention } from "@/hooks/useLiturgy";
import type { BookingStatus, CalendarMass, IntentionBooking } from "@/src/types/liturgy";
import AffectedBanner from "./AffectedBanner";
import Bi from "./Bi";
import { FormError } from "./shared";
import { NameSlot, type Slot } from "./OfficeBookingForm";
import { TAMIL_RE, NOT_TAMIL, opt } from "./shared";

/** Which Mass: date plus slot or exception id. Both ids null means the day itself (affected bookings). */
export interface MassRef {
  date: string;
  slot_id: string | null;
  exception_id: string | null;
}

const LIMIT = 100;

/** "HH:mm" on a date is Asia/Kolkata wall time, whatever the browser's zone. */
function startOf(date: string, time: string): number {
  return new Date(`${date.slice(0, 10)}T${time}:00+05:30`).getTime();
}

const STATUS: Record<BookingStatus, { ta: string; en: string; bg: string; fg: string }> = {
  confirmed: { ta: "உறுதி", en: "Confirmed", bg: "var(--primary-tint)", fg: "var(--primary)" },
  offered: { ta: "நிறைவேறியது", en: "Offered", bg: "var(--surface-container-low)", fg: "var(--on-surface-variant)" },
  cancelled: { ta: "ரத்து", en: "Cancelled", bg: "var(--error-container)", fg: "var(--on-error-container)" },
};

function Badge({ bg, fg, children }: { bg: string; fg: string; children: React.ReactNode }) {
  return <span className="px-2 py-0.5 rounded text-[11px] font-bold" style={{ backgroundColor: bg, color: fg }}>{children}</span>;
}

export default function MassDrawer({
  date, mass, affected, onClose, onOffice,
}: {
  date: string;
  /** Read from the live calendar by the page; null for the day-only view. */
  mass: CalendarMass | null;
  affected: IntentionBooking[];
  onClose: () => void;
  onOffice: (m: CalendarMass) => void;
}) {
  const mark = useMarkIntentionsOffered();
  const createRule = useCreateMassRule();
  const cancelAll = useCancelForMass();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { data: res, isLoading } = useIntentionList(
    mass ? { date, slot_id: mass.slot_id ?? undefined, exception_id: mass.slot_id ? undefined : mass.exception_id ?? undefined, limit: LIMIT } : {},
    !!mass,
  );
  const list = res?.data?.items ?? [];
  const dayAffected = affected;
  const total = res?.data?.total ?? 0;

  const massQuery = mass ? new URLSearchParams({ date, ...(mass.slot_id ? { slot_id: mass.slot_id } : mass.exception_id ? { exception_id: mass.exception_id } : {}) }).toString() : "";

  async function markOffered() {
    if (!mass) return;
    setError(null);
    setNotice(null);
    const r = await mark.mutateAsync({ date, slot_id: mass.slot_id ?? undefined, exception_id: mass.slot_id ? undefined : mass.exception_id ?? undefined });
    if (r.success && (r.data?.updated ?? 0) === 0) setNotice("குறிக்க எதுவும் இல்லை / Nothing to mark");
    else if (r.success) setNotice(`நிறைவேற்றப்பட்டது: ${r.data?.updated ?? 0} / Marked offered: ${r.data?.updated ?? 0}`);
    else setError(r.message || "செய்ய இயலவில்லை / Could not mark offered");
  }

  /** Opens or closes intentions on this one Mass for this one day, over any general rule. */
  async function overrideDay() {
    if (!mass?.slot_id && !mass?.exception_id) return;
    setError(null);
    setNotice(null);
    const opening = !mass.accepts_intentions;
    const payload = {
      kind: "intentions" as const,
      // A timetable Mass is named by its slot; an extra Mass by its own row.
      selector: { church_scope: "all" as const, ...(mass.slot_id ? { slot_id: mass.slot_id } : { exception_id: mass.exception_id }) },
      pattern: { type: "once" as const, date },
      accepts_intentions: opening,
      reason_ta: opening ? "இந்த நாளில் கருத்து ஏற்கப்படும்" : "இந்த நாளில் கருத்து இல்லை",
      reason_en: opening ? "Intentions taken on this day" : "No intentions on this day",
    };
    let r = await createRule.mutateAsync(payload);
    if (!r.success && /intentions are booked/i.test(r.message ?? "") && window.confirm(r.message)) {
      r = await createRule.mutateAsync({ ...payload, confirm: true });
    }
    if (!r.success) setError(r.message || "செய்ய இயலவில்லை / Could not change");
  }

  /** The Mass is off or changed: every booking on it is cancelled and each paid one marked refund due. */
  async function cancelBookings() {
    if (!mass) return;
    setError(null);
    setNotice(null);
    const r = await cancelAll.mutateAsync({
      date,
      ...(mass.slot_id ? { slot_id: mass.slot_id } : { exception_id: mass.exception_id ?? undefined }),
      reason_ta: "திருப்பலி மாற்றம்",
      reason_en: "Mass changed",
    });
    if (r.success) setNotice(`ரத்து: ${r.data?.cancelled ?? 0}, பணம் திருப்ப: ${r.data?.refund_due ?? 0} / Cancelled: ${r.data?.cancelled ?? 0}, refund due: ${r.data?.refund_due ?? 0}`);
    else setError(r.message || "செய்ய இயலவில்லை / Could not cancel");
  }

  // eslint-disable-next-line react-hooks/purity -- a one-off read at render; the button re-checks on each open
  const notStarted = mass ? Date.now() < startOf(date, mass.time) : false;
  const title = mass ? `${mass.time} · ${mass.name_ta} — ${formatDate(date)}` : `${formatDate(date)}`;

  return (
    <SlideOver open title={title} description={mass?.name_en ?? undefined} onClose={onClose}>
      <div className="space-y-4">
        <AffectedBanner byDate={new Map(dayAffected.length ? [[date, dayAffected]] : [])} />
        {dayAffected.length > 0 && (
          <ul className="space-y-3">
            {dayAffected.map((b) => <BookingRow key={b.id} b={b} />)}
          </ul>
        )}

        {mass && (
          <>
            <p className="text-sm text-on-surface-variant">
              {mass.booked_names}{mass.max_names != null ? ` / ${mass.max_names}` : ""} பெயர்கள் / names
              {(mass.held_names ?? 0) > 0 && <span style={{ color: "var(--on-warning-container)" }}> (+{mass.held_names} நிலுவையில் / pending)</span>}
            </p>
            {!mass.accepts_intentions && (
              <p className="text-sm rounded-lg px-3 py-2" style={{ backgroundColor: "var(--warning-container)", color: "var(--on-warning-container)" }}>
                <Bi ta={mass.closed_reason_ta ?? "இந்தத் திருப்பலியில் கருத்து ஏற்கப்படாது"} en={mass.closed_reason_en ?? "This Mass does not take intentions"} />
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => onOffice(mass)} disabled={!mass.accepts_intentions} className="px-3 py-2 rounded-lg text-xs font-bold disabled:opacity-50" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
                <Bi ta="+ அலுவலகப் பதிவு" en="Office booking" />
              </button>
              {(mass.slot_id || mass.exception_id) && (
                <button type="button" onClick={overrideDay} disabled={createRule.isPending} className="px-3 py-2 rounded-lg border text-xs font-bold disabled:opacity-50" style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}>
                  {mass.accepts_intentions ? <Bi ta="இந்த நாளில் கருத்து நிறுத்து" en="Close intentions this day" /> : <Bi ta="இந்த நாளில் கருத்து திற" en="Open intentions this day" />}
                </button>
              )}
              {mass.bookings_count > 0 && (
                <ConfirmDialog
                  tone="danger"
                  title="அனைத்துப் பதிவுகளையும் ரத்து செய்யவா? / Cancel every booking on this Mass?"
                  message="ஒவ்வொரு பதிவும் ரத்து செய்யப்படும்; பணம் செலுத்தியவை திருப்பித் தரப்பட வேண்டியவையாகக் குறிக்கப்படும். / Each booking is cancelled and every paid one is marked refund due."
                  confirmLabel="ரத்து செய் / Cancel all"
                  cancelLabel="வேண்டாம் / Keep"
                  onConfirm={cancelBookings}
                  trigger={
                    <button type="button" className="px-3 py-2 rounded-lg border text-xs font-bold" style={{ borderColor: "color-mix(in srgb, var(--error) 45%, transparent)", color: "var(--on-error-container)" }}>
                      <Bi ta="அனைத்தையும் ரத்து செய்" en="Cancel all bookings" />
                    </button>
                  }
                />
              )}
              <Link href={`/mass-intentions/reading-sheet?${massQuery}`} className="px-3 py-2 rounded-lg border text-xs font-bold" style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}>
                <Bi ta="வாசிப்புத் தாள்" en="Reading sheet" />
              </Link>
              <ConfirmDialog
                tone="primary"
                title="நிறைவேற்றப்பட்டது? / Mark offered?"
                message="இந்தத் திருப்பலியின் உறுதியான பதிவுகள் அனைத்தும் நிறைவேற்றப்பட்டதாகக் குறிக்கப்படும். / Every confirmed booking on this Mass will be marked as offered."
                confirmLabel="நிறைவேற்றப்பட்டது / Mark offered"
                cancelLabel="வேண்டாம் / Cancel"
                onConfirm={markOffered}
                trigger={
                  <button
                    type="button"
                    disabled={notStarted}
                    title={notStarted ? "திருப்பலி தொடங்கும் முன் குறிக்க முடியாது / Cannot mark before the Mass starts" : undefined}
                    className="px-3 py-2 rounded-lg border text-xs font-bold disabled:opacity-50"
                    style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}
                  >
                    <Bi ta="நிறைவேற்றப்பட்டது" en="Mark offered" />
                  </button>
                }
              />
            </div>
            <FormError message={error} />
            {notice && <p role="status" className="text-sm px-3 py-2 rounded-lg" style={{ backgroundColor: "var(--primary-tint)", color: "var(--primary)" }}>{notice}</p>}

            {isLoading ? (
              <p className="text-sm text-on-surface-variant">ஏற்றுகிறது… / Loading…</p>
            ) : res && !res.success ? (
              <FormError message={res.message || "ஏற்ற இயலவில்லை / Could not load"} />
            ) : list.length === 0 ? (
              <p className="text-sm text-on-surface-variant">பதிவுகள் இல்லை / No bookings</p>
            ) : (
              <>
                {total > list.length && <p className="text-xs text-on-surface-variant">முதல் {list.length} / மொத்தம் {total} காட்டப்படுகிறது / Showing first {list.length} of {total}</p>}
                <ul className="space-y-3">
                  {list.map((b) => <BookingRow key={b.id} b={b} />)}
                </ul>
              </>
            )}
          </>
        )}
      </div>
    </SlideOver>
  );
}

function BookingRow({ b }: { b: IntentionBooking }) {
  const update = useUpdateIntention();
  const clearRefund = useClearRefund();
  const [cancelling, setCancelling] = useState(false);
  const [editingNames, setEditingNames] = useState(false);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [nameErrors, setNameErrors] = useState<Record<number, string>>({});
  // eslint-disable-next-line react-hooks/purity -- read once per render
  const started = b.occurrences.length > 0 && Date.now() >= Math.min(...b.occurrences.map((o) => startOf(o.date, o.time)));
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const st = STATUS[b.status];

  async function cancel() {
    if (!reason.trim()) return setError("காரணம் தேவை / A reason is required");
    setError(null);
    const r = await update.mutateAsync({ id: b.id, payload: { cancel_reason: reason.trim() } });
    if (r.success) { setCancelling(false); setReason(""); }
    else setError(r.message || "ரத்து செய்ய இயலவில்லை / Could not cancel");
  }

  function beginEdit() {
    setSlots(b.names.map((n) => ({ member_id: n.member_id ?? undefined, name_ta: n.name_ta, name_en: n.name_en ?? "" })));
    setNameErrors({});
    setError(null);
    setEditingNames(true);
  }
  async function saveNames() {
    const errs: Record<number, string> = {};
    const filled = slots.filter((s, i) => {
      const used = i === 0 || s.name_ta.trim() || s.name_en.trim() || s.member_id;
      if (used && !TAMIL_RE.test(s.name_ta)) errs[i] = NOT_TAMIL;
      return used;
    });
    setNameErrors(errs);
    if (Object.keys(errs).length) return;
    setError(null);
    const r = await update.mutateAsync({
      id: b.id,
      payload: { names: filled.map((s) => ({ member_id: s.member_id, name_ta: s.name_ta.trim(), name_en: opt(s.name_en) })) },
    });
    if (r.success) setEditingNames(false);
    else setError(r.message || "சேமிக்க இயலவில்லை / Could not save");
  }

  return (
    <li className="rounded-lg border p-3 space-y-2" style={{ borderColor: "var(--outline-variant)" }}>
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge bg={b.source === "office" ? "var(--warning-container)" : "var(--secondary-container)"} fg={b.source === "office" ? "var(--on-warning-container)" : "var(--on-secondary-container)"}>
          {b.source === "office" ? "அலுவலகம் / Office" : "செயலி / App"}
        </Badge>
        <Badge bg={st.bg} fg={st.fg}>{st.ta} / {st.en}</Badge>
        {b.refund_due && <Badge bg="var(--error-container)" fg="var(--on-error-container)">பணம் திருப்பித் தர வேண்டும் / Refund due</Badge>}
        {b.expired && <Badge bg="var(--surface-container)" fg="var(--on-surface-variant)">காலாவதி / Expired</Badge>}
        <span className="ml-auto text-sm font-semibold">{formatPaise(b.amount)}</span>
      </div>
      <p className="text-sm">
        {b.names.map((n) => n.name_ta + (n.name_en ? ` (${n.name_en})` : "")).join(", ")}
      </p>
      <p className="text-xs text-on-surface-variant">
        {b.reason?.name_ta ?? "—"}{b.reason?.name_en ? ` / ${b.reason.name_en}` : ""}
        {b.template?.name_ta ? ` · ${b.template.name_ta}` : ""}
        {b.payment.receipt_number ? ` · ரசீது / Receipt ${b.payment.receipt_number}` : ""}
        {b.requested_by_name_ta ? ` · ${b.requested_by_name_ta}` : ""}
        {b.requested_by_phone ? ` · ${b.requested_by_phone}` : ""}
      </p>
      {b.cancel_reason && <p className="text-xs" style={{ color: "var(--on-error-container)" }}>ரத்து காரணம் / Cancelled: {b.cancel_reason}</p>}
      {b.refund_due && (
        <button type="button" disabled={clearRefund.isPending} onClick={() => clearRefund.mutate(b.id)} className="px-3 py-1.5 rounded-lg border text-xs font-semibold disabled:opacity-50" style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}>
          <Bi ta="திருப்பிக் கொடுத்தாயிற்று" en="Mark refunded" />
        </button>
      )}

      {b.status === "confirmed" && !cancelling && !editingNames && !started && (
        <button type="button" onClick={beginEdit} className="mr-2 px-3 py-1.5 rounded-lg border text-xs font-semibold" style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}>
          <Bi ta="பெயர்களைத் திருத்து" en="Edit names" />
        </button>
      )}
      {editingNames && (
        <div className="space-y-2">
          {slots.map((s, i) => (
            <NameSlot key={i} index={i} slot={s} error={nameErrors[i]} onChange={(v) => setSlots((cur) => cur.map((x, j) => (j === i ? v : x)))} />
          ))}
          <FormError message={error} />
          <div className="flex gap-2">
            <button type="button" onClick={() => { setEditingNames(false); setError(null); }} className="px-3 py-1.5 rounded-lg border text-xs font-medium" style={{ borderColor: "var(--outline-variant)" }}>
              <Bi ta="வேண்டாம்" en="Cancel" />
            </button>
            <button type="button" onClick={saveNames} disabled={update.isPending} className="px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-50" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
              {update.isPending ? "…" : <Bi ta="சேமி" en="Save" />}
            </button>
          </div>
        </div>
      )}
      {b.status === "confirmed" && !cancelling && !editingNames && (
        <button type="button" onClick={() => setCancelling(true)} className="px-3 py-1.5 rounded-lg border text-xs font-semibold" style={{ borderColor: "color-mix(in srgb, var(--error) 45%, transparent)", color: "var(--on-error-container)" }}>
          <Bi ta="ரத்து செய்" en="Cancel booking" />
        </button>
      )}
      {cancelling && (
        <div className="space-y-2">
          <label htmlFor={`cancel-${b.id}`} className="text-xs font-bold" style={{ color: "var(--on-surface-variant)" }}>
            <Bi ta="ரத்து செய்யும் காரணம் *" en="Reason for cancelling" />
          </label>
          <TextArea id={`cancel-${b.id}`} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
          <FormError message={error} />
          <div className="flex gap-2">
            <button type="button" onClick={() => { setCancelling(false); setError(null); }} className="px-3 py-1.5 rounded-lg border text-xs font-medium" style={{ borderColor: "var(--outline-variant)" }}>
              <Bi ta="வேண்டாம்" en="Keep" />
            </button>
            <button type="button" onClick={cancel} disabled={update.isPending} className="px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-50" style={{ backgroundColor: "var(--error)", color: "var(--on-error)" }}>
              {update.isPending ? "…" : <Bi ta="ரத்து செய்" en="Cancel booking" />}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
