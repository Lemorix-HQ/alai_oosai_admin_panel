"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import PageShell from "@/components/ui/PageShell";
import FilterBar from "@/components/ui/FilterBar";
import ResourceTable, { type Column } from "@/components/ui/ResourceTable";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import CellLink from "@/components/ui/CellLink";
import RevealedAccessCode from "@/components/families/RevealedAccessCode";
import StatusPill, { type Tone } from "@/components/ui/StatusPill";
import {
  useAccessCodeRequests,
  useDeliverAccessCodeRequest,
  useDismissAccessCodeRequest,
  useIssueAccessCode,
  useReleaseAccessCodeRequest,
  useTakeAccessCodeRequest,
} from "@/hooks/useSelfService";
import { useAnbiyams, useMandalams } from "@/hooks/useStructure";
import { formatDateOr, formatDateTime } from "@/lib/utils";
import type { AccessCodeRequest, Anbiyam, Mandalam } from "@/src/types";

const STATE: Record<AccessCodeRequest["state"], { label: string; tone: Tone; icon: string }> = {
  waiting: { label: "Waiting", tone: "warning", icon: "hourglass_empty" },
  taken: { label: "Taken", tone: "info", icon: "person" },
  code_issued: { label: "Code issued — awaiting delivery", tone: "success", icon: "key" },
};

const linkButton = "text-xs font-bold disabled:opacity-50";

/**
 * What a household's own "request a code" on `/family-update` leaves for
 * staff to act on — worked as a ticket, so two people never handle one
 * family at once: **Take Request** claims it (the server lets exactly one
 * person win), the taker issues the code through the same
 * `issueAccessCodeAction` the family page uses, and **Code Delivered** —
 * pressed only once the family has it — is what closes it. Everyone else
 * sees who is handling each request; its phone number stays with the taker.
 */
export default function CodeIssueManagementPage() {
  return (
    <Suspense fallback={<p className="text-sm text-on-surface-variant">Loading…</p>}>
      <CodeIssueManagement />
    </Suspense>
  );
}

function CodeIssueManagement() {
  const params = useSearchParams();
  // The server narrows the list to the caller's Anbiyams whatever is asked;
  // these only narrow it further.
  const { data, isLoading } = useAccessCodeRequests({
    q: params.get("q") ?? undefined,
    state: params.get("state") ?? undefined,
    anbiyam_id: params.get("anbiyam_id") ?? undefined,
    mandalam_id: params.get("mandalam_id") ?? undefined,
  });
  const { data: anbiyamRes } = useAnbiyams();
  const { data: mandalamRes } = useMandalams();
  const anbiyams = (anbiyamRes?.data ?? []) as Anbiyam[];
  const mandalams = (mandalamRes?.data ?? []) as Mandalam[];
  const take = useTakeAccessCodeRequest();
  const release = useReleaseAccessCodeRequest();
  const deliver = useDeliverAccessCodeRequest();
  const dismiss = useDismissAccessCodeRequest();
  const [error, setError] = useState<string | null>(null);
  const [revealing, setRevealing] = useState<AccessCodeRequest | null>(null);
  const [revealed, setRevealed] = useState<{ requestId: string; code: string; familyCode: string } | null>(null);

  const rows = data?.data ?? [];

  async function run(action: { mutateAsync: (id: string) => Promise<{ success: boolean; message: string }> }, id: string) {
    setError(null);
    const res = await action.mutateAsync(id);
    if (!res.success) setError(res.message);
    return res.success;
  }

  async function markDelivered(id: string) {
    if (await run(deliver, id)) {
      if (revealed?.requestId === id) setRevealed(null);
    }
  }

  const columns: Column<AccessCodeRequest>[] = [
    {
      key: "family_code",
      header: "Family",
      render: (r) =>
        r.family_id ? (
          <CellLink href={`/families/${r.family_id}`} title="Open this family's card" className="font-bold">
            {r.family_code ?? "—"}
          </CellLink>
        ) : (
          <span className="font-bold" style={{ color: "var(--primary)" }}>{r.family_code ?? "—"}</span>
        ),
    },
    {
      key: "phone",
      header: "Contact number",
      render: (r) => (
        <span className="text-sm" style={{ color: "var(--primary)" }}>
          {r.phone ?? (r.state === "waiting" ? "—" : <span className="text-outline">With the handler</span>)}
        </span>
      ),
    },
    {
      key: "requested_at",
      header: "Requested",
      secondary: true,
      render: (r) => <span className="text-sm text-on-surface-variant">{formatDateOr(r.requested_at)}</span>,
    },
    {
      key: "state",
      header: "Status",
      render: (r) => <StatusPill {...STATE[r.state]} />,
    },
    {
      key: "taken_by",
      header: "Handled by",
      render: (r) =>
        r.taken_by_name ? (
          <span className="text-sm" style={{ color: "var(--primary)" }}>
            <span className="font-bold">{r.is_mine ? "You" : r.taken_by_name}</span>
            {r.taken_at && <span className="text-on-surface-variant"> · {formatDateTime(r.taken_at)}</span>}
          </span>
        ) : (
          <span className="text-sm text-outline">—</span>
        ),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (r) => (
        <span className="flex justify-end gap-3 whitespace-nowrap">
          {r.state === "waiting" && (
            <button
              type="button"
              className={linkButton}
              style={{ color: "var(--primary)" }}
              disabled={!r.family_id || take.isPending}
              onClick={() => run(take, r._id)}
            >
              Take Request
            </button>
          )}
          {r.is_mine && r.state === "taken" && (
            <button
              type="button"
              className={linkButton}
              style={{ color: "var(--primary)" }}
              disabled={!r.family_id}
              onClick={() => setRevealing(r)}
            >
              Issue Code
            </button>
          )}
          {r.is_mine && r.state === "code_issued" && (
            <>
              <button
                type="button"
                className={linkButton}
                style={{ color: "var(--primary)" }}
                disabled={deliver.isPending}
                onClick={() => markDelivered(r._id)}
              >
                Code Delivered
              </button>
              <button
                type="button"
                className={linkButton}
                style={{ color: "var(--on-surface-variant)" }}
                disabled={!r.family_id}
                onClick={() => setRevealing(r)}
              >
                Issue new code
              </button>
            </>
          )}
          {r.can_release && (
            <ConfirmDialog
              trigger={<button className={linkButton} style={{ color: "var(--on-surface-variant)" }}>Release</button>}
              title={`Release the request for ${r.family_code ?? "this family"}?`}
              message={
                r.state === "code_issued"
                  ? "It goes back to Waiting for anyone to take, and the code already issued stops working."
                  : "It goes back to Waiting for anyone to take."
              }
              confirmLabel="Release"
              onConfirm={async () => {
                if ((await run(release, r._id)) && revealed?.requestId === r._id) setRevealed(null);
              }}
            />
          )}
          {r.can_dismiss && r.state !== "code_issued" && (
            <ConfirmDialog
              trigger={<button className={linkButton} style={{ color: "var(--error)" }}>Dismiss</button>}
              title={`Dismiss this request for ${r.family_code ?? "this family"}?`}
              message="The household will have to request a code again if they still need one."
              confirmLabel="Dismiss"
              onConfirm={async () => {
                await run(dismiss, r._id);
              }}
            />
          )}
        </span>
      ),
    },
  ];

  return (
    <PageShell
      title="Code Issue Management"
      subtitle="Security code requests raised from the family self-service form. Take a request before working on it."
    >
      <FilterBar
        searchPlaceholder="Search by family code…"
        tamilSearch={false}
        filters={[
          {
            key: "state",
            label: "Status",
            options: Object.entries(STATE).map(([value, s]) => ({ value, label: s.label })),
          },
          {
            key: "anbiyam_id",
            label: "Anbiyam",
            options: anbiyams.map((a) => ({
              value: a._id,
              label: `${a.code}${a.name_ta ? ` · ${a.name_ta}` : ""}`,
            })),
          },
          {
            key: "mandalam_id",
            label: "Mandalam",
            options: mandalams.map((m) => ({ value: m._id, label: `${m.code} · ${m.name}` })),
          },
        ]}
      />

      {error && (
        <div
          className="mb-4 px-4 py-3 rounded-lg text-sm font-medium"
          style={{ backgroundColor: "var(--error-container)", color: "var(--on-error-container)" }}
        >
          {error}
        </div>
      )}

      {revealing?.family_id && (
        <IssuePanel
          familyId={revealing.family_id}
          familyCode={revealing.family_code ?? ""}
          onIssued={(code) => {
            setRevealed({ requestId: revealing._id, code, familyCode: revealing.family_code ?? "" });
            setRevealing(null);
          }}
          onCancel={() => setRevealing(null)}
          onError={(message) => {
            setError(message);
            setRevealing(null);
          }}
        />
      )}

      {revealed && (
        <div className="mb-4">
          <RevealedAccessCode
            code={revealed.code}
            familyCode={revealed.familyCode}
            doneLabel={deliver.isPending ? "Saving…" : "Code Delivered"}
            doneHint="Press Code Delivered only once the family has the code — that closes the request."
            onDone={() => markDelivered(revealed.requestId)}
          />
        </div>
      )}

      {isLoading ? (
        <p className="text-sm text-on-surface-variant">Loading…</p>
      ) : (
        <ResourceTable
          rows={rows}
          columns={columns}
          empty={{
            icon: "key",
            title: "No pending requests",
            description: "A household asking for a code on /family-update will show up here.",
          }}
        />
      )}
    </PageShell>
  );
}

/**
 * A small confirm step before issuing — issuing replaces whatever code might
 * already be out for this family, same as `AccessCodeCard`'s own dialog.
 */
function IssuePanel({
  familyId,
  familyCode,
  onIssued,
  onCancel,
  onError,
}: {
  familyId: string;
  familyCode: string;
  onIssued: (code: string) => void;
  onCancel: () => void;
  onError: (message: string) => void;
}) {
  const issue = useIssueAccessCode(familyId);

  return (
    <div className="mb-4 rounded-lg border p-4 flex flex-wrap items-center justify-between gap-3" style={{ borderColor: "var(--outline-variant)" }}>
      <p className="text-sm text-on-surface-variant">
        Issue a code for <strong>{familyCode || "this family"}</strong>? If one is already out, it
        stops working immediately.
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={issue.isPending}
          onClick={async () => {
            const res = await issue.mutateAsync();
            if (!res.success || !res.data) {
              onError(res.message);
              return;
            }
            onIssued(res.data.code);
          }}
          className="px-3 py-2 rounded-lg text-xs font-bold disabled:opacity-60"
          style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
        >
          {issue.isPending ? "Issuing…" : "Confirm issue"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-2 rounded-lg border text-xs font-bold"
          style={{ borderColor: "var(--outline-variant)", color: "var(--on-surface-variant)" }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
