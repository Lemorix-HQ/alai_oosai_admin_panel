"use client";

import { useRouter } from "next/navigation";
import { use, useState } from "react";
import PageShell from "@/components/ui/PageShell";
import { DateInput, Field, FormActions, FormCard, Select, TextArea, TextInput } from "@/components/ui/Field";
import { useFamily, useMoveMemberOut } from "@/hooks/useFamilies";
import { formatDate } from "@/lib/utils";
import type { MoveOutPayload } from "@/actions/families.actions";

/**
 * A member leaving for another parish — for a marriage, or for work.
 *
 * Her record stays here, on this card, marked as gone: she drops out of the
 * live list and the parish's counts and is listed under "Moved away". If the
 * other parish also uses Alai Osai, its staff add her there themselves.
 */
const today = () => new Date().toISOString().slice(0, 10);

export default function MoveOutPage({
  params,
}: {
  params: Promise<{ id: string; memberId: string }>;
}) {
  const { id, memberId } = use(params);
  const router = useRouter();
  const { data, isLoading } = useFamily(id);
  const moveOut = useMoveMemberOut();

  const [parish, setParish] = useState("");
  const [reason, setReason] = useState<MoveOutPayload["reason"]>("marriage");
  const [effectiveOn, setEffectiveOn] = useState(today);
  const [note, setNote] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const family = data?.data;
  const person = family?.members.find((m) => m._id === memberId);
  const name = person ? person.name_ta || person.name : "";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!parish.trim()) return setError("Name the parish she is moving to.");
    // A second press, after the summary below has been read, is the confirmation.
    if (!confirming) return setConfirming(true);

    const res = await moveOut.mutateAsync({
      memberId,
      payload: {
        to_parish_name: parish.trim(),
        reason,
        effective_on: effectiveOn || undefined,
        note: note.trim() || undefined,
      },
    });
    if (!res.success) {
      setConfirming(false);
      return setError(res.message);
    }
    router.push(`/families/${id}`);
  }

  if (isLoading) {
    return (
      <PageShell title="Moved to another parish">
        <p className="text-sm text-on-surface-variant">Loading…</p>
      </PageShell>
    );
  }
  if (!family || !person) {
    return (
      <PageShell title="Moved to another parish" breadcrumb={[{ href: "/families", label: "Families" }]}>
        <p className="text-sm text-on-surface-variant">That member is not on this family&apos;s card.</p>
      </PageShell>
    );
  }

  return (
    <PageShell
      title={`${name} — moved to another parish`}
      subtitle="The record stays on this card, listed under Moved away. She is no longer counted in this parish."
      breadcrumb={[
        { href: "/families", label: "Families" },
        { href: `/families/${id}`, label: family.family_code },
        { label: "Moved to another parish" },
      ]}
    >
      <form onSubmit={submit} className="space-y-4 max-w-2xl">
        <FormCard title="Where to">
          <Field label="Parish" hint="The parish she is moving to, as the family names it.">
            <TextInput
              value={parish}
              placeholder="St. Antony's, Tuticorin"
              onChange={(e) => {
                setParish(e.target.value);
                setConfirming(false);
              }}
            />
          </Field>
          <Field label="Reason">
            <Select
              value={reason}
              onChange={(e) => {
                setReason(e.target.value as MoveOutPayload["reason"]);
                setConfirming(false);
              }}
            >
              <option value="marriage">Marriage</option>
              <option value="migration">Migration</option>
              <option value="other">Other</option>
            </Select>
          </Field>
          <Field label="Date">
            <DateInput
              value={effectiveOn}
              onValueChange={(v) => {
                setEffectiveOn(v);
                setConfirming(false);
              }}
            />
          </Field>
          <Field label="Note" hint="Optional.">
            <TextArea value={note} rows={2} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </FormCard>

        {confirming && (
          <div className="rounded-lg px-4 py-3 text-sm" style={{ backgroundColor: "var(--warning-container)", color: "var(--on-warning-container)" }}>
            Mark <span className="font-bold">{name}</span> as moved to{" "}
            <span className="font-bold">{parish.trim()}</span>
            {effectiveOn && ` on ${formatDate(effectiveOn)}`}? Press the button again to confirm.
          </div>
        )}

        <FormActions
          submitting={moveOut.isPending}
          submitLabel={confirming ? "Confirm" : "Record the move"}
          onCancel={() => router.push(`/families/${id}`)}
          error={error}
        />
      </form>
    </PageShell>
  );
}
