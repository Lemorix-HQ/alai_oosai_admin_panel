"use client";

import { useId, useState } from "react";
import Bi from "@/components/liturgy/Bi";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import StatusPill, { type Tone } from "@/components/ui/StatusPill";
import { useRegisterEntry, useApproveCorrection, useRejectCorrection, useCancelCorrection } from "@/hooks/useOffice";
import { correctionLabel, REGISTER_TYPE_LABELS } from "@/src/lib/correction-fields";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import { formatDateTime, formatIfDate } from "@/lib/utils";
import type { CorrectionStatus, RegisterCorrectionRequest, RegisterEntryRow } from "@/types/office";

const STATUS: Record<CorrectionStatus, { ta: string; en: string; tone: Tone }> = {
  pending_assistant: { ta: "உதவிப் பங்குத்தந்தையின் ஒப்புதலுக்காக", en: "Waiting for the assistant priest", tone: "warning" },
  pending_priest: { ta: "பங்குத்தந்தையின் ஒப்புதலுக்காக", en: "Waiting for the parish priest", tone: "warning" },
  applied: { ta: "செயல்படுத்தப்பட்டது", en: "Applied", tone: "success" },
  rejected: { ta: "நிராகரிக்கப்பட்டது", en: "Rejected", tone: "danger" },
  cancelled: { ta: "திரும்பப் பெறப்பட்டது", en: "Cancelled", tone: "neutral" },
  stale: { ta: "காலாவதியானது — மீண்டும் எழுப்பவும்", en: "Stale — raise it again", tone: "neutral" },
};
const ROLE: Record<string, string> = { assistant: "உதவிப் பங்குத்தந்தை / Assistant priest", priest: "பங்குத்தந்தை / Parish priest" };
const RAISED: Record<string, string> = { assistant: "உதவிப் பங்குத்தந்தை / Assistant priest", priest: "பங்குத்தந்தை / Parish priest", staff: "பணியாளர் / Staff" };

function entryName(e: RegisterEntryRow | undefined): string {
  if (!e) return "";
  if (e.register_type === "marriage") return [e.groom_name, e.bride_name].filter(Boolean).join(" & ");
  return e.person_name || e.person_name_ta || "";
}

/**
 * What the viewer may do with a request. Approve/Reject follow the server's `can_decide`, which knows
 * what the panel cannot (whether an assistant priest is left to take the first step). An older API
 * without it: the step it waits on, never one they raised or already decided.
 */
export function correctionActions(r: RegisterCorrectionRequest, viewerId: string | undefined, can: (p: string) => boolean) {
  const pending = r.status === "pending_assistant" || r.status === "pending_priest";
  const mine = Boolean(viewerId) && String(r.raised_by) === viewerId;
  const decided = r.steps.some((s) => String(s.by) === viewerId);
  const stepOk =
    r.status === "pending_priest" ? can(P.register.correctApprove)
    : r.status === "pending_assistant" ? can(P.register.correctReview) && !can(P.register.correctApprove)
    : false;
  const decide = typeof r.can_decide === "boolean" ? r.can_decide && pending && !mine : pending && !mine && !decided && stepOk;
  return { decide, cancel: pending && mine, mine };
}

type Mode = "none" | "approve" | "reject";

export default function CorrectionCard({ request: r, onError }: { request: RegisterCorrectionRequest; onError?: (message: string | null) => void }) {
  const { can, user } = useSession();
  const entry = useRegisterEntry(r.entry_id);
  const approve = useApproveCorrection();
  const reject = useRejectCorrection();
  const cancel = useCancelCorrection();
  const [mode, setMode] = useState<Mode>("none");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const noteId = useId();

  const act = correctionActions(r, user?.id, can);
  const busy = approve.isPending || reject.isPending || cancel.isPending;
  const st = STATUS[r.status];
  const type = REGISTER_TYPE_LABELS[r.register_type];
  const field = correctionLabel(r.field);
  const name = entryName(entry.data?.data?.entry);

  async function run(p: Promise<{ success: boolean; message: string }>) {
    setError(null);
    onError?.(null);
    const res = await p.catch(() => ({ success: false, message: "தொடர்பு பிழை / Could not reach the server" }));
    // The refetch after a refused write can unmount this card, so the page keeps the message too.
    if (!res.success) { setError(res.message); onError?.(res.message); return; }
    setMode("none");
    setNote("");
  }

  const btn = "px-3 py-1.5 rounded-lg text-xs font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50";

  return (
    <article className="bg-surface-container-lowest rounded-xl p-4 sm:p-5 shadow-sm space-y-3" aria-label={`${type.en} ${field.en}`}>
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-on-surface">
            <Bi ta={type.ta} en={type.en} />
          </p>
          <p className="text-sm text-on-surface-variant mt-0.5">{name || (entry.isLoading ? "…" : `${field.ta} / ${field.en}`)}</p>
        </div>
        <StatusPill label={`${st.ta} / ${st.en}`} tone={st.tone} />
      </header>

      <div>
        <p className="text-xs font-bold text-on-surface-variant"><Bi ta={field.ta} en={field.en} /></p>
        <p className="text-sm text-on-surface mt-1 break-words">
          <span className="text-on-surface-variant">{formatIfDate(r.old_value)}</span>
          <span aria-label="to"> → </span>
          <span className="font-bold">{formatIfDate(r.new_value)}</span>
        </p>
      </div>

      <dl className="text-sm space-y-1">
        <div><dt className="inline font-bold text-on-surface-variant">காரணம் / Reason (தமிழ்): </dt><dd className="inline text-on-surface">{r.reason_ta}</dd></div>
        <div><dt className="inline font-bold text-on-surface-variant">Reason (English): </dt><dd className="inline text-on-surface">{r.reason_en}</dd></div>
        <div><dt className="inline font-bold text-on-surface-variant">எழுப்பியவர் / Raised by: </dt><dd className="inline text-on-surface">{act.mine ? "நீங்கள் / You" : RAISED[r.raised_class]} · {formatDateTime(r.createdAt)}</dd></div>
      </dl>

      {r.steps.length > 0 && (
        <div>
          <p className="text-xs font-bold text-on-surface-variant mb-1">வரலாறு / History</p>
          <ol className="space-y-1 text-sm">
            {r.steps.map((s, i) => (
              <li key={i} className="text-on-surface">
                <span className="font-bold">{s.decision === "approved" ? "ஒப்புதல் / Approved" : "நிராகரிப்பு / Rejected"}</span>
                {" · "}{ROLE[s.role]}{String(s.by) === user?.id ? " (நீங்கள் / you)" : ""}{" · "}{formatDateTime(s.at)}
                {s.note ? <span className="text-on-surface-variant"> — {s.note}</span> : null}
              </li>
            ))}
          </ol>
        </div>
      )}

      {error && <p role="alert" className="text-sm font-semibold" style={{ color: "var(--error)" }}>{error}</p>}

      {(act.decide || act.cancel) && (
        <div className="space-y-2">
          {mode !== "none" && (
            <div className="space-y-2">
              <label htmlFor={noteId} className="block text-xs font-bold text-on-surface-variant">
                {mode === "reject" ? "நிராகரிப்புக் காரணம் (தேவை) / Reason for rejecting (required)" : "குறிப்பு (விருப்பம்) / Note (optional)"}
              </label>
              <textarea
                id={noteId}
                value={note}
                maxLength={500}
                rows={2}
                onChange={(e) => setNote(e.target.value)}
                aria-required={mode === "reject"}
                className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy || (mode === "reject" && !note.trim())}
                  className={`${btn} text-on-primary`}
                  style={{ backgroundColor: mode === "reject" ? "var(--error)" : "var(--primary)" }}
                  onClick={() => run(mode === "reject" ? reject.mutateAsync({ id: r._id, note }) : approve.mutateAsync({ id: r._id, note }))}
                >
                  {mode === "reject" ? "நிராகரிப்பை உறுதி செய் / Confirm reject" : "ஒப்புதலை உறுதி செய் / Confirm approve"}
                </button>
                <button type="button" disabled={busy} className={`${btn} border border-outline-variant text-on-surface`} onClick={() => { setMode("none"); setNote(""); setError(null); }}>
                  ரத்து / Back
                </button>
              </div>
            </div>
          )}
          {mode === "none" && (
            <div className="flex flex-wrap gap-2">
              {act.decide && (
                <>
                  <button type="button" disabled={busy} className={`${btn} text-on-primary`} style={{ backgroundColor: "var(--primary)" }} onClick={() => { setError(null); setMode("approve"); }}>
                    ஒப்புதல் / Approve
                  </button>
                  <button type="button" disabled={busy} className={`${btn} border border-outline-variant text-on-surface`} onClick={() => { setError(null); setMode("reject"); }}>
                    நிராகரி / Reject
                  </button>
                </>
              )}
              {act.cancel && (
                <ConfirmDialog
                  trigger={<button type="button" disabled={busy} className={`${btn} border border-outline-variant text-on-surface`}>{cancel.isPending ? "…" : "திரும்பப் பெறு / Cancel request"}</button>}
                  title="கோரிக்கையைத் திரும்பப் பெறவா? / Withdraw this request?"
                  message="இந்தத் திருத்தக் கோரிக்கை ரத்தாகும். / This correction request will be withdrawn."
                  confirmLabel="திரும்பப் பெறு / Withdraw"
                  cancelLabel="இல்லை / No"
                  onConfirm={() => run(cancel.mutateAsync(r._id))}
                />
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
