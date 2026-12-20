"use client";

import { useState } from "react";
import Bi from "@/components/liturgy/Bi";
import { BField, FormError, NOT_TAMIL, TAMIL_RE } from "@/components/liturgy/shared";
import { Select, TamilTextArea, TextArea } from "@/components/ui/Field";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useCompleteMeeting, useUpdateServiceRequest } from "@/hooks/useOffice";
import { useStaff } from "@/hooks/useAccess";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import { formatDateTime } from "@/lib/utils";
import { NEXT_STATUS, STATUS_EN, statusTa } from "./labels";
import type { RequestStaffView, ServiceStatus } from "@/types/office";

const SELF_APPROVE = "நீங்கள் எழுப்பிய கோரிக்கையை நீங்களே அங்கீகரிக்க முடியாது / You can't approve a request you raised";
const btn = "px-4 py-2.5 rounded-lg text-sm font-bold disabled:opacity-50";
const PRINTED_WARNING = "அச்சிட்ட ஆவணம் இனி சரிபார்ப்பில் செல்லாது / The printed document will stop verifying.";
/** The statuses the server's complete-meeting accepts (its OPEN_STATUSES). */
const MEETING_OPEN: ServiceStatus[] = ["submitted", "in_review", "approved", "ready"];

/**
 * Status moves, the Tamil note a refusal needs, staff notes and assignment. Every refusal the server
 * gives is shown as it came; the approve button only explains in advance when it can know.
 */
export default function RequestWorkflow({ request }: { request: RequestStaffView }) {
  const { can, user } = useSession();
  const update = useUpdateServiceRequest();
  const complete = useCompleteMeeting();
  const staffQ = useStaff({ account_type: "parish_staff", limit: "100" });
  const [error, setError] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [publicNote, setPublicNote] = useState("");
  const [staffNote, setStaffNote] = useState("");
  const [meetingNote, setMeetingNote] = useState("");

  const id = request._id;
  const selfRaised = Boolean(user?.id && request.raised_by_user_id && String(request.raised_by_user_id) === user.id);
  // A certificate or letter becomes ready by being issued (its own page), never by hand. A meeting
  // never goes ready or completed by hand either: only the priest's "Meeting held" finishes one.
  const moves = NEXT_STATUS[request.status].filter((s) => {
    if (request.kind === "meeting") return s !== "ready" && s !== "completed";
    return s !== "ready";
  });
  const canHoldMeeting = request.kind === "meeting" && can(P.letter.canonicalIssue) && MEETING_OPEN.includes(request.status);
  // Cancelling or rejecting after a document was printed takes that document out of verification.
  // Completing does not: a completed request's document stays valid.
  const printed = typeof request.details.certificate_issue_id === "string" && Boolean(request.details.certificate_issue_id);
  // Checked before the confirm opens: the trigger stays disabled while the note is not Tamil.
  const meetingNoteBad = Boolean(meetingNote.trim()) && !TAMIL_RE.test(meetingNote);
  const confirmMessage = (to: ServiceStatus) =>
    [
      to === "cancelled" ? "இந்தக் கோரிக்கை ரத்து செய்யப்படும் / This request will be cancelled." : "இந்தக் கோரிக்கை நிறைவு செய்யப்படும் / This request will be marked completed.",
      "இதைத் திரும்பப் பெற முடியாது / This cannot be undone.",
      to === "cancelled" && printed ? PRINTED_WARNING : "",
    ].filter(Boolean).join(" ");

  async function send(payload: Parameters<typeof update.mutateAsync>[0]["payload"], then?: () => void) {
    setError(null);
    const res = await update.mutateAsync({ id, payload });
    if (!res.success) return setError(res.message);
    then?.();
  }

  function onMove(to: ServiceStatus) {
    if (to === "rejected") return setRejecting(true);
    void send({ status: to });
  }
  function submitReject() {
    if (!TAMIL_RE.test(publicNote)) return setError(NOT_TAMIL);
    void send({ status: "rejected", public_note_ta: publicNote.trim() }, () => { setRejecting(false); setPublicNote(""); });
  }

  const staff = staffQ.data?.data ?? [];

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="text-xs font-bold text-on-surface-variant"><Bi ta="நிலையை மாற்று" en="Move to" /></div>
        {moves.length === 0 && <p className="text-sm text-on-surface-variant">இனி மாற்றங்கள் இல்லை / No further moves</p>}
        <div className="flex flex-wrap gap-2">
          {moves.map((to) => {
            const approveBlocked = to === "approved" && (selfRaised || !can(P.service.approve));
            const why = to === "approved" ? (selfRaised ? SELF_APPROVE : !can(P.service.approve) ? "அங்கீகரிக்க அனுமதி இல்லை / You may not approve requests" : undefined) : undefined;
            const danger = to === "rejected" || to === "cancelled";
            const style = danger ? { border: "1px solid color-mix(in srgb, var(--error) 45%, transparent)", color: "var(--on-error-container)", backgroundColor: "var(--surface-container-lowest)" } : { backgroundColor: "var(--primary)", color: "var(--on-primary)" };
            if (to === "cancelled" || to === "completed") {
              return (
                <ConfirmDialog key={to}
                  trigger={<button type="button" disabled={update.isPending} className={btn} style={style}><Bi ta={statusTa({ status: to })} en={STATUS_EN[to]} /></button>}
                  title={to === "cancelled" ? "ரத்து செய்யவா? / Cancel this request?" : "நிறைவு செய்யவா? / Complete this request?"}
                  message={confirmMessage(to)}
                  confirmLabel={to === "cancelled" ? "ரத்து செய் / Cancel request" : "நிறைவு / Complete"}
                  cancelLabel="வேண்டாம் / Keep"
                  tone={to === "cancelled" ? "danger" : "primary"}
                  onConfirm={() => send({ status: to })}
                />
              );
            }
            return (
              <button key={to} type="button" disabled={update.isPending || approveBlocked} title={why} aria-label={why ? `${STATUS_EN[to]} — ${why}` : undefined}
                onClick={() => onMove(to)} className={btn} style={style}>
                <Bi ta={statusTa({ status: to })} en={STATUS_EN[to]} />
              </button>
            );
          })}
        </div>
        {selfRaised && moves.includes("approved") && <p className="text-xs" style={{ color: "var(--on-error-container)" }}>{SELF_APPROVE}</p>}
        {rejecting && (
          <div className="rounded-lg border p-3 space-y-2" style={{ borderColor: "color-mix(in srgb, var(--error) 45%, transparent)" }}>
            {printed && <p className="text-xs font-semibold" style={{ color: "var(--on-error-container)" }}>{PRINTED_WARNING}</p>}
            <BField ta="குடும்பத்திற்கான குறிப்பு" en="Note to the family (Tamil, required)" required lang="tamil">
              <TamilTextArea rows={3} value={publicNote} onChange={(e) => setPublicNote(e.target.value)} />
            </BField>
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => { setRejecting(false); setError(null); }} className="px-4 py-2 rounded-lg border text-sm" style={{ borderColor: "var(--outline-variant)" }}><Bi ta="மூடு" en="Cancel" /></button>
              <button type="button" disabled={update.isPending || !publicNote.trim()} onClick={submitReject} className={btn} style={{ backgroundColor: "var(--on-error-container)", color: "var(--on-primary)" }}><Bi ta="நிராகரி" en="Reject" /></button>
            </div>
          </div>
        )}
        {canHoldMeeting && (
          <div className="rounded-lg border p-3 space-y-2" style={{ borderColor: "var(--outline-variant)" }}>
            <BField ta="சந்திப்புக் குறிப்பு (தமிழ்)" en="Meeting note (Tamil, optional)" lang="tamil" error={meetingNoteBad ? NOT_TAMIL : null}>
              <TamilTextArea rows={2} value={meetingNote} onChange={(e) => setMeetingNote(e.target.value)} />
            </BField>
            <ConfirmDialog
              trigger={<button type="button" disabled={complete.isPending || meetingNoteBad} className={btn} style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}><Bi ta="சந்திப்பு நடந்தது" en="Meeting held" /></button>}
              title="சந்திப்பு நடந்ததா? / Mark the meeting held?"
              message="இந்தக் கோரிக்கை நிறைவு செய்யப்படும் / This completes the request. இதைத் திரும்பப் பெற முடியாது / This cannot be undone."
              confirmLabel="நடந்தது / Meeting held"
              cancelLabel="வேண்டாம் / Not yet"
              tone="primary"
              onConfirm={async () => {
                setError(null);
                const res = await complete.mutateAsync({ id, note_ta: meetingNote.trim() || undefined });
                if (!res.success) return setError(res.message);
                setMeetingNote("");
              }}
            />
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <BField ta="ஒப்படைப்பு" en="Assigned to">
          <Select value={request.assigned_to ?? ""} disabled={update.isPending} onChange={(e) => e.target.value && void send({ assigned_to: e.target.value })}>
            <option value="">— {staffQ.data && !staffQ.data.success ? "பட்டியல் இல்லை / list unavailable" : "யாருமில்லை / nobody"} —</option>
            {request.assigned_to && !staff.some((s) => s._id === request.assigned_to) && <option value={request.assigned_to}>{request.assigned_to}</option>}
            {staff.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </Select>
        </BField>
      </div>

      <div className="space-y-2">
        <div className="text-xs font-bold text-on-surface-variant"><Bi ta="அலுவலகக் குறிப்புகள்" en="Staff notes (not shown to the family)" /></div>
        {(request.staff_notes ?? []).length === 0 && <p className="text-sm text-on-surface-variant">குறிப்புகள் இல்லை / No notes</p>}
        <ul className="space-y-1 text-sm">
          {(request.staff_notes ?? []).map((n, i) => (
            <li key={i} className="rounded-lg px-3 py-2" style={{ backgroundColor: "var(--surface)" }}>{n.text}<div className="text-[11px] text-on-surface-variant">{formatDateTime(n.at)}</div></li>
          ))}
        </ul>
        <div className="flex flex-col sm:flex-row gap-2">
          <TextArea rows={2} value={staffNote} onChange={(e) => setStaffNote(e.target.value)} placeholder="குறிப்பு / Note" />
          <button type="button" disabled={update.isPending || !staffNote.trim()} className={`${btn} sm:self-end`} style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
            onClick={() => void send({ staff_note: staffNote.trim() }, () => setStaffNote(""))}>
            <Bi ta="சேர்" en="Add" />
          </button>
        </div>
      </div>
      <FormError message={error} />
    </div>
  );
}
