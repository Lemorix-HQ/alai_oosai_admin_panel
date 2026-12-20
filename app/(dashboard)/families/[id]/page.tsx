"use client";

import Link from "next/link";
import { use, useState } from "react";
import PageShell from "@/components/ui/PageShell";
import StatusPill from "@/components/ui/StatusPill";
import Avatar from "@/components/ui/Avatar";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { FormCard, Select } from "@/components/ui/Field";
import FamilyTimeline from "@/components/families/FamilyTimeline";
import AccessCodeCard from "@/components/families/AccessCodeCard";
import { PermissionGate } from "@/src/session/PermissionGate";
import { P } from "@/src/session/permissions";
import { formatDate } from "@/lib/utils";
import { useCloseFamily, useFamily, useRemoveMember, useUpdateFamily } from "@/hooks/useFamilies";
import {
  MARITAL_LABEL,
  MEMBER_STATUS_LABEL,
  PASTORAL_FLAG_LABEL,
  RELATIONSHIP_LABEL,
  RESIDENCE_LABEL,
  VERIFICATION_LABEL,
  ageFrom,
  cardNumber,
  verificationTone,
} from "@/src/lib/domain-labels";
import type { Member } from "@/src/types";

function MemberRow({
  m,
  familyId,
  canEdit,
  readOnly,
  isHead,
}: {
  m: Member;
  familyId: string;
  canEdit: boolean;
  /** The family has left the register, so its people are shown but not edited. */
  readOnly: boolean;
  /** The head cannot be moved off the card; someone else must be made head first. */
  isHead: boolean;
}) {
  const remove = useRemoveMember(familyId);
  const age = ageFrom(m.date_of_birth);

  return (
    <li className="py-3 flex items-start justify-between gap-3 border-t first:border-t-0" style={{ borderColor: "var(--outline-variant)" }}>
      <div className="flex items-start gap-3 min-w-0">
        <Avatar name={m.name_ta || m.name} photo={m.photo} size={32} className="mt-0.5" />
        <div className="min-w-0">
        <p className="font-semibold text-sm" style={{ color: "var(--primary)" }}>
          {m.name_ta || m.name}
          {m.name_ta && m.name && <span className="text-outline font-normal"> · {m.name}</span>}
        </p>
        <p className="text-xs text-on-surface-variant">
          {RELATIONSHIP_LABEL[m.relationship_to_head] ?? m.relationship_to_head}
          {" · "}
          {m.gender === "male" ? "M" : "F"}
          {age !== null && ` · ${age}${m.dob_is_estimated ? "≈" : ""}`}
          {m.marital_status && m.marital_status !== "unknown" && ` · ${MARITAL_LABEL[m.marital_status]}`}
          {m.phone && ` · ${m.phone}`}
        </p>
        {(() => {
          // Read-only echo of the three activity blocks. Muted once the newest
          // of them is behind the current year, so a stale record looks stale.
          const year = new Date().getFullYear();
          const parts: string[] = [];
          if (m.schooling && typeof m.schooling.school_id !== "string") {
            parts.push(
              [m.schooling.standard, m.schooling.school_id.name].filter(Boolean).join(" · "),
            );
          }
          if (m.college && typeof m.college.college_id !== "string") {
            parts.push([m.college.degree, m.college.college_id.name].filter(Boolean).join(" · "));
          }
          if (m.work && typeof m.work.occupation_id !== "string") {
            const place =
              m.work.place_id && typeof m.work.place_id !== "string" ? m.work.place_id.name : null;
            parts.push([m.work.occupation_id.name, place].filter(Boolean).join(" · "));
          }
          if (parts.length === 0) return null;
          const newest = Math.max(
            m.schooling?.as_of_year ?? 0,
            m.college?.as_of_year ?? 0,
            m.work?.as_of_year ?? 0,
          );
          return (
            <p className={`text-xs ${newest < year ? "text-outline" : "text-on-surface-variant"}`}>
              {parts.join(" / ")} · {newest}
            </p>
          );
        })()}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {m.status !== "active" && (
          <StatusPill label={MEMBER_STATUS_LABEL[m.status] ?? m.status} tone="neutral" />
        )}
        {!readOnly && (
          <PermissionGate permission={P.member.update}>
            <Link href={`/members/${m._id}/edit`} className="text-xs font-bold" style={{ color: "var(--primary)" }}>
              Edit
            </Link>
          </PermissionGate>
        )}
        {!readOnly && !isHead && m.status === "active" && (
          <PermissionGate permission={P.member.move}>
            <Link
              href={`/families/${familyId}/members/${m._id}/move`}
              className="text-xs font-bold"
              style={{ color: "var(--primary)" }}
            >
              Move
            </Link>
            <Link
              href={`/families/${familyId}/members/${m._id}/move-out`}
              className="text-xs font-bold"
              style={{ color: "var(--on-warning-container)" }}
            >
              Left parish
            </Link>
          </PermissionGate>
        )}
        {canEdit && !readOnly && (
          <ConfirmDialog
            trigger={<button className="text-xs font-bold" style={{ color: "var(--error)" }}>Remove</button>}
            title={`Remove ${m.name}?`}
            message="The record is soft-deleted, not erased — registers and certificates referencing this person stay intact."
            confirmLabel="Remove"
            onConfirm={() => remove.mutateAsync(m._id).then(() => undefined)}
          />
        )}
      </div>
    </li>
  );
}

export default function FamilyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, isLoading } = useFamily(id);
  const update = useUpdateFamily(id);
  const close = useCloseFamily(id);
  const [error, setError] = useState<string | null>(null);

  const family = data?.data;

  if (isLoading) {
    return (
      <PageShell title="Family">
        <p className="text-sm text-on-surface-variant">Loading…</p>
      </PageShell>
    );
  }
  if (!family) {
    return (
      <PageShell title="Family" breadcrumb={[{ href: "/families", label: "Families" }]}>
        <p className="text-sm text-on-surface-variant">{data?.message ?? "Family not found."}</p>
      </PageShell>
    );
  }

  const anbiyam = typeof family.anbiyam_id === "string" ? null : family.anbiyam_id;
  const members = family.members ?? [];
  const mergedInto =
    family.merged_into && typeof family.merged_into !== "string" ? family.merged_into : null;
  /** Left the register: kept for reference, never edited again. */
  const isHistorical = family.status !== "active";
  const headId =
    typeof family.head_member_id === "string" ? family.head_member_id : family.head_member_id?._id;

  return (
    <PageShell
      title={cardNumber(family.family_code, family.card_year)}
      subtitle={
        anbiyam
          ? `${anbiyam.code}${anbiyam.name_ta ? ` · ${anbiyam.name_ta}` : ""}`
          : undefined
      }
      breadcrumb={[{ href: "/families", label: "Families" }, { label: family.family_code }]}
      action={
        // A family that has left is a historical record, so it is shown but
        // never altered — the API refuses a transfer or close on one, and
        // editing it would rewrite what a paper record is checked against.
        isHistorical ? undefined : (
          <div className="flex flex-wrap gap-2">
            <PermissionGate permission={P.member.create}>
              <Link
                href={`/families/${id}/members/new`}
                className="font-bold py-2.5 px-4 rounded-lg border text-sm"
                style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}
              >
                Add member
              </Link>
            </PermissionGate>
            <PermissionGate permission={P.family.transfer}>
              <Link
                href={`/families/${id}/transfer`}
                className="font-bold py-2.5 px-4 rounded-lg border text-sm"
                style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}
              >
                Transfer
              </Link>
            </PermissionGate>
            <PermissionGate permission={P.family.update}>
              <Link
                href={`/families/${id}/edit`}
                className="font-bold py-2.5 px-5 rounded-lg text-sm shadow-sm"
                style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
              >
                Edit
              </Link>
            </PermissionGate>
          </div>
        )
      }
    >
      {error && (
        <div className="mb-4 px-4 py-3 rounded-lg text-sm font-medium" style={{ backgroundColor: "var(--error-container)", color: "var(--on-error-container)" }}>
          {error}
        </div>
      )}

      {family.status !== "active" && (
        <div className="mb-4 px-4 py-3 rounded-lg text-sm font-medium" style={{ backgroundColor: "var(--warning-container)", color: "var(--on-warning-container)" }}>
          This family is {family.status.replace("_", " ")}
          {mergedInto && (
            <>
              {" into "}
              <Link href={`/families/${mergedInto._id}`} className="font-mono font-bold underline">
                {mergedInto.family_code}
              </Link>
            </>
          )}
          . Its position {family.serial_in_anbiyam} in{" "}
          {anbiyam?.code ?? "the Anbiyam"} has been released and may already belong to another household.
        </div>
      )}

      <div className="flex flex-wrap gap-2 mb-4">
        <StatusPill
          label={VERIFICATION_LABEL[family.verification_status] ?? family.verification_status}
          tone={verificationTone(family.verification_status)}
        />
        <StatusPill
          label={family.completeness?.members_complete ? "Member list complete" : "Member list incomplete"}
          tone={family.completeness?.members_complete ? "success" : "warning"}
        />
        <StatusPill
          label={RESIDENCE_LABEL[family.residence?.status ?? "unknown"]}
          tone={family.residence?.status === "resident" ? "info" : "neutral"}
        />
        {(family.pastoral_flags ?? []).map((f) => (
          <StatusPill key={f} label={PASTORAL_FLAG_LABEL[f] ?? f} tone="warning" />
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <FormCard title={`Members (${members.length})`}>
            {members.length === 0 ? (
              <p className="text-sm text-on-surface-variant">
                Nobody recorded yet. A seeded family carries only its head and spouse until a visit fills in the rest.
              </p>
            ) : (
              <ul>
                {members.map((m) => (
                  <PermissionGateMemberRow
                    key={m._id}
                    m={m}
                    familyId={id}
                    readOnly={isHistorical}
                    isHead={m._id === headId}
                  />
                ))}
              </ul>
            )}

            <PermissionGate permission={P.family.update}>
              {isHistorical ? null : (
              <div className="pt-3 border-t" style={{ borderColor: "var(--outline-variant)" }}>
                <label className="text-xs font-bold uppercase tracking-wider block mb-1.5" style={{ color: "var(--on-surface-variant)" }}>
                  Is this member list complete?
                </label>
                <Select
                  value={family.completeness?.members_complete ? "true" : "false"}
                  onChange={async (e) => {
                    const res = await update.mutateAsync({
                      members_complete: e.target.value === "true",
                    });
                    if (!res.success) setError(res.message);
                  }}
                >
                  <option value="false">No — people are still missing</option>
                  <option value="true">Yes — everyone is recorded</option>
                </Select>
                <p className="text-xs text-on-surface-variant mt-1">
                  Recorded rather than inferred: a family with two members entered looks exactly
                  like a family of two.
                </p>
              </div>
              )}
            </PermissionGate>
          </FormCard>

          {(family.married_out ?? []).length > 0 && (
            <FormCard
              title={`Moved away (${family.married_out.length})`}
              description="Born into this family, or once on its card, and now on another card or in another parish. Still listed here."
            >
              <ul className="space-y-2 text-sm">
                {family.married_out.map((m) => {
                  const now = typeof m.family_id === "string" ? null : m.family_id;
                  const leftParish = m.status === "transferred_out";
                  return (
                    <li key={m._id} className="flex items-center justify-between gap-3">
                      <span>{m.name_ta || m.name}</span>
                      <span className="text-xs text-outline text-right">
                        {leftParish ? (
                          <>
                            {m.transferred_to_parish_name ?? "Another parish"}
                            {m.transferred_out_on && ` · ${formatDate(m.transferred_out_on)}`}
                          </>
                        ) : now && now._id !== id ? (
                          <Link
                            href={`/families/${now._id}`}
                            className="font-mono font-bold hover:underline"
                            style={{ color: "var(--primary)" }}
                          >
                            {now.family_code}
                          </Link>
                        ) : (
                          "Within the parish"
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </FormCard>
          )}

          <FamilyTimeline familyId={id} />
        </div>

        <div className="space-y-4">
          <FormCard title="Household">
            <dl className="space-y-2 text-sm">
              {[
                ["Family code", family.family_code],
                ["Position in Anbiyam", String(family.serial_in_anbiyam)],
                ["Card year", family.card_year ? String(family.card_year) : "—"],
                ["Phone", family.primary_phone ?? "—"],
                ["Record source", family.completeness?.source ?? "—"],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-[11px] font-bold uppercase tracking-wider text-outline">{label}</dt>
                  <dd className="text-on-surface">{value}</dd>
                </div>
              ))}
            </dl>
          </FormCard>

          {family.notes && (
            <FormCard title="Notes">
              <p className="text-sm text-on-surface whitespace-pre-wrap">{family.notes}</p>
            </FormCard>
          )}

          {/* Gated here rather than inside the card so the status query never
              mounts for staff who cannot issue one — the route requires the
              permission and would answer 403. Same reasoning as
              PermissionGateMemberRow below. */}
          {family.status === "active" && (
            <PermissionGate permission={P.family.accessCodeManage}>
              <AccessCodeCard familyId={id} familyCode={family.family_code} />
            </PermissionGate>
          )}

          {family.status === "active" && (
            <PermissionGate permission={P.family.close}>
              <FormCard title="Close this family">
                <p className="text-xs text-on-surface-variant">
                  Closing releases position {family.serial_in_anbiyam} in {anbiyam?.code ?? "this Anbiyam"}.
                  The next household added there will be issued this same code.
                </p>
                <div className="flex flex-wrap gap-2">
                  {(["transferred_out", "closed"] as const).map((status) => (
                    <ConfirmDialog
                      key={status}
                      trigger={
                        <button
                          className="px-3 py-2 rounded-lg border text-xs font-bold"
                          style={{ borderColor: "var(--outline-variant)", color: "var(--error)" }}
                        >
                          {status.replace("_", " ")}
                        </button>
                      }
                      title={`Mark ${family.family_code} as ${status.replace("_", " ")}?`}
                      message={`The record is kept and its history stays readable, but ${family.family_code} becomes free for the next family in this Anbiyam.`}
                      confirmLabel="Confirm"
                      requireTyping={family.family_code}
                      onConfirm={async () => {
                        const res = await close.mutateAsync({ status });
                        if (!res.success) setError(res.message);
                      }}
                    />
                  ))}
                  {/* A merge needs a destination and a decision about the people, so it
                      gets a form of its own rather than a one-click confirmation. */}
                  <Link
                    href={`/families/${id}/merge`}
                    className="px-3 py-2 rounded-lg border text-xs font-bold"
                    style={{ borderColor: "var(--outline-variant)", color: "var(--error)" }}
                  >
                    merged
                  </Link>
                </div>
              </FormCard>
            </PermissionGate>
          )}
        </div>
      </div>
    </PageShell>
  );
}

/** Split so the delete hook is only mounted for users who can act on it. */
function PermissionGateMemberRow({
  m,
  familyId,
  readOnly,
  isHead,
}: {
  m: Member;
  familyId: string;
  readOnly: boolean;
  isHead: boolean;
}) {
  return (
    <PermissionGate
      permission={P.member.delete}
      fallback={<MemberRow m={m} familyId={familyId} canEdit={false} readOnly={readOnly} isHead={isHead} />}
    >
      <MemberRow m={m} familyId={familyId} canEdit readOnly={readOnly} isHead={isHead} />
    </PermissionGate>
  );
}
