"use client";

import { useRouter } from "next/navigation";
import { use, useState } from "react";
import PageShell from "@/components/ui/PageShell";
import { DateInput, Field, FormActions, FormCard, Select, TextInput } from "@/components/ui/Field";
import MemberFields, {
  emptyMember,
  memberNameError,
  valuesToPayload,
  type MemberValues,
} from "@/components/families/MemberFields";
import { useFamilies, useFamily, useMembers, useMoveMembers } from "@/hooks/useFamilies";
import { useAnbiyams } from "@/hooks/useStructure";
import { MARITAL_LABEL, RELATIONSHIP_LABEL } from "@/src/lib/domain-labels";
import { MEMBER_RELATIONSHIPS } from "@/src/types";
import type { MoveMembersPayload } from "@/actions/families.actions";
import type { Anbiyam, Family, Member, MemberRelationship } from "@/src/types";

/**
 * Moving people from one family card to another — a daughter marrying into
 * her husband's family, or a couple starting a card of their own.
 *
 * Starts from the person whose row was clicked; others can be added, from any
 * card, so a couple from two families moves in one save. The head of a card is
 * never offered: someone else must be made head first, and the API refuses it
 * anyway.
 */

interface Mover {
  member: Member;
  relationship_to_head: MemberRelationship | "";
  marital_status: Member["marital_status"] | "";
}

const codeOf = (m: Member) => (typeof m.family_id === "string" ? "" : m.family_id.family_code);
const familyIdOf = (m: Member) => (typeof m.family_id === "string" ? m.family_id : m.family_id._id);

/** What a person most likely becomes on the card they join. Unset when unclear. */
function suggest(m: Member, toNewFamily: boolean): MemberRelationship | "" {
  if (toNewFamily) return m.gender === "female" ? "thunaivi" : "";
  if (m.gender === "female" && m.relationship_to_head === "magal") return "marumagal";
  return "";
}

const today = () => new Date().toISOString().slice(0, 10);

export default function MoveMemberPage({
  params,
}: {
  params: Promise<{ id: string; memberId: string }>;
}) {
  const { id, memberId } = use(params);
  const router = useRouter();
  const { data: familyRes, isLoading } = useFamily(id);
  const move = useMoveMembers();
  const { data: anbiyamRes } = useAnbiyams();

  const family = familyRes?.data;
  const first = family?.members.find((m) => m._id === memberId);

  const [movers, setMovers] = useState<Mover[] | null>(null);
  const [mode, setMode] = useState<"existing" | "new">("existing");
  const [target, setTarget] = useState<Family | null>(null);
  const [familySearch, setFamilySearch] = useState("");
  const [personSearch, setPersonSearch] = useState("");
  const [anbiyamId, setAnbiyamId] = useState("");
  const [headKind, setHeadKind] = useState<"member" | "person">("member");
  const [headMember, setHeadMember] = useState<Member | null>(null);
  const [headSearch, setHeadSearch] = useState("");
  const [headPerson, setHeadPerson] = useState<MemberValues>(() =>
    emptyMember({ relationship_to_head: "head", gender: "male", marital_status: "married" }),
  );
  const [primaryPhone, setPrimaryPhone] = useState("");
  const [effectiveOn, setEffectiveOn] = useState(today);
  const [reason, setReason] = useState("Marriage");
  const [error, setError] = useState<string | null>(null);

  // The clicked member seeds the list once the family has loaded.
  const list: Mover[] =
    movers ??
    (first
      ? [{ member: first, relationship_to_head: suggest(first, false), marital_status: "married" }]
      : []);

  const familyQuery = familySearch.trim();
  const { data: familyResults, isFetching: findingFamilies } = useFamilies(
    { q: familyQuery, limit: "8" },
    { enabled: mode === "existing" && familyQuery.length >= 2 },
  );
  const personQuery = personSearch.trim();
  const { data: personResults } = useMembers(
    { q: personQuery, status: "active", limit: "8" },
    { enabled: personQuery.length >= 2 },
  );
  const headQuery = headSearch.trim();
  const { data: headResults } = useMembers(
    { q: headQuery, status: "active", limit: "8" },
    { enabled: headQuery.length >= 2 },
  );

  const chosen = new Set([...list.map((x) => x.member._id), headMember?._id].filter(Boolean));
  const pickable = (query: string, rows: Member[] | undefined) =>
    query.length >= 2 ? (rows ?? []).filter((m) => !chosen.has(m._id)) : [];
  const anbiyams = ((anbiyamRes?.data ?? []) as Anbiyam[]).filter((a) => a.status === "active");
  const sourceIds = new Set(list.map((x) => familyIdOf(x.member)));
  const familyCandidates =
    familyQuery.length >= 2
      ? ((familyResults?.data?.rows ?? []) as Family[]).filter((f) => !sourceIds.has(f._id))
      : [];

  function update(i: number, patch: Partial<Mover>) {
    setMovers(list.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  }
  function add(m: Member) {
    setMovers([
      ...list,
      // Only the first person is assumed to be marrying; a child moving with
      // a parent keeps whatever status they have.
      { member: m, relationship_to_head: suggest(m, mode === "new"), marital_status: "" },
    ]);
    setPersonSearch("");
  }
  function remove(i: number) {
    setMovers(list.filter((_, j) => j !== i));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (list.some((x) => !x.relationship_to_head)) {
      return setError("Choose what each person will be on the card they join.");
    }

    let to: MoveMembersPayload["to"];
    if (mode === "existing") {
      if (!target) return setError("Pick the family they are joining.");
      to = { family_id: target._id };
    } else {
      if (!anbiyamId) return setError("Choose the Anbiyam for the new family.");
      if (headKind === "member") {
        if (!headMember) return setError("Choose who heads the new family.");
        to = { new_family: { anbiyam_id: anbiyamId, primary_phone: primaryPhone.trim() || undefined, head: { member_id: headMember._id } } };
      } else {
        const nameError = memberNameError(headPerson);
        if (nameError) return setError(nameError);
        const person = { ...valuesToPayload(headPerson), relationship_to_head: "head" as const };
        delete (person as { status?: string }).status;
        to = { new_family: { anbiyam_id: anbiyamId, primary_phone: primaryPhone.trim() || undefined, head: { person } } };
      }
    }

    const res = await move.mutateAsync({
      members: list.map((x) => ({
        member_id: x.member._id,
        relationship_to_head: x.relationship_to_head as MemberRelationship,
        marital_status: x.marital_status || undefined,
      })),
      to,
      effective_on: effectiveOn || undefined,
      reason: reason.trim() || undefined,
    });
    if (!res.success) return setError(res.message);
    router.push(`/families/${res.data?.family?._id ?? id}`);
  }

  if (isLoading) {
    return (
      <PageShell title="Move">
        <p className="text-sm text-on-surface-variant">Loading…</p>
      </PageShell>
    );
  }
  if (!family || !first) {
    return (
      <PageShell title="Move" breadcrumb={[{ href: "/families", label: "Families" }]}>
        <p className="text-sm text-on-surface-variant">That member is not on this family&apos;s card.</p>
      </PageShell>
    );
  }

  return (
    <PageShell
      title={`Move ${first.name_ta || first.name}`}
      subtitle="To another family's card, or to a new family. They stay listed on the card they leave."
      breadcrumb={[
        { href: "/families", label: "Families" },
        { href: `/families/${id}`, label: family.family_code },
        { label: "Move" },
      ]}
    >
      <form onSubmit={submit} className="space-y-4 max-w-3xl">
        <FormCard title="Moving" description="Add the spouse here too when a couple moves together.">
          <ul className="space-y-3">
            {list.map((x, i) => (
              <li key={x.member._id} className="grid gap-2 sm:grid-cols-[1fr_12rem_9rem_auto] sm:items-center">
                <div className="min-w-0">
                  <p className="text-sm font-semibold" style={{ color: "var(--primary)" }}>
                    {x.member.name_ta || x.member.name}
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    {codeOf(x.member) || family.family_code} ·{" "}
                    {RELATIONSHIP_LABEL[x.member.relationship_to_head] ?? x.member.relationship_to_head}
                  </p>
                </div>
                <Select
                  aria-label="Will be"
                  value={x.relationship_to_head}
                  onChange={(e) => update(i, { relationship_to_head: e.target.value as MemberRelationship })}
                >
                  <option value="">Will be…</option>
                  {MEMBER_RELATIONSHIPS.filter((r) => r !== "head").map((r) => (
                    <option key={r} value={r}>{RELATIONSHIP_LABEL[r] ?? r}</option>
                  ))}
                </Select>
                <Select
                  aria-label="Marital status"
                  value={x.marital_status}
                  onChange={(e) => update(i, { marital_status: e.target.value as Member["marital_status"] })}
                >
                  <option value="">Unchanged</option>
                  {Object.entries(MARITAL_LABEL).map(([k, label]) => (
                    <option key={k} value={k}>{label}</option>
                  ))}
                </Select>
                {i > 0 ? (
                  <button type="button" className="text-xs font-bold" style={{ color: "var(--error)" }} onClick={() => remove(i)}>
                    Remove
                  </button>
                ) : (
                  <span />
                )}
              </li>
            ))}
          </ul>

          <Field label="Add another member" hint="Search the parish by name. A family's head cannot be moved.">
            <TextInput value={personSearch} placeholder="Name" onChange={(e) => setPersonSearch(e.target.value)} />
          </Field>
          <ul className="divide-y" style={{ borderColor: "var(--outline-variant)" }}>
            {pickable(personQuery, personResults?.data?.rows as Member[] | undefined).map((m) => (
              <li key={m._id}>
                <button type="button" className="w-full text-left py-2 flex items-baseline gap-3" onClick={() => add(m)}>
                  <span className="text-sm font-semibold" style={{ color: "var(--primary)" }}>{m.name_ta || m.name}</span>
                  <span className="text-xs text-on-surface-variant">
                    {codeOf(m)} · {RELATIONSHIP_LABEL[m.relationship_to_head] ?? m.relationship_to_head}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </FormCard>

        <FormCard title="To">
          <div className="flex gap-6 text-sm">
            <label className="flex items-center gap-2">
              <input type="radio" checked={mode === "existing"} onChange={() => setMode("existing")} />
              An existing family
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" checked={mode === "new"} onChange={() => setMode("new")} />
              A new family
            </label>
          </div>

          {mode === "existing" ? (
            target ? (
              <div className="rounded-lg p-4 flex items-center justify-between gap-3" style={{ backgroundColor: "var(--primary-tint)" }}>
                <div>
                  <p className="text-2xl font-black font-mono" style={{ color: "var(--primary)" }}>{target.family_code}</p>
                  <p className="text-xs text-on-surface-variant">
                    {typeof target.head_member_id === "string" || !target.head_member_id
                      ? "No head recorded"
                      : target.head_member_id.name_ta || target.head_member_id.name}
                  </p>
                </div>
                <button type="button" className="text-xs font-bold" style={{ color: "var(--error)" }} onClick={() => setTarget(null)}>
                  Change
                </button>
              </div>
            ) : (
              <>
                <Field label="Find the family" hint="Search by family code or phone.">
                  <TextInput value={familySearch} placeholder="SEB-23" onChange={(e) => setFamilySearch(e.target.value)} />
                </Field>
                {familyQuery.length >= 2 && findingFamilies && <p className="text-xs text-outline">Searching…</p>}
                {familyQuery.length >= 2 && !findingFamilies && familyCandidates.length === 0 && (
                  <p className="text-xs text-on-surface-variant">No active family matches that.</p>
                )}
                <ul className="divide-y" style={{ borderColor: "var(--outline-variant)" }}>
                  {familyCandidates.map((f) => (
                    <li key={f._id}>
                      <button type="button" className="w-full text-left py-2.5 flex items-baseline gap-3" onClick={() => setTarget(f)}>
                        <span className="font-mono text-sm font-bold" style={{ color: "var(--primary)" }}>{f.family_code}</span>
                        <span className="text-xs text-on-surface-variant">
                          {typeof f.head_member_id === "string" || !f.head_member_id
                            ? "No head recorded"
                            : f.head_member_id.name_ta || f.head_member_id.name}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )
          ) : (
            <>
              <Field label="Anbiyam" hint="The new family takes the lowest free number in it.">
                <Select value={anbiyamId} onChange={(e) => setAnbiyamId(e.target.value)}>
                  <option value="">Select an Anbiyam…</option>
                  {anbiyams.map((a) => (
                    <option key={a._id} value={a._id}>{a.code} · {a.name_ta || a.name}</option>
                  ))}
                </Select>
              </Field>

              <div className="flex gap-6 text-sm">
                <label className="flex items-center gap-2">
                  <input type="radio" checked={headKind === "member"} onChange={() => setHeadKind("member")} />
                  Head is already in the parish
                </label>
                <label className="flex items-center gap-2">
                  <input type="radio" checked={headKind === "person"} onChange={() => setHeadKind("person")} />
                  Head is new to the parish
                </label>
              </div>

              {headKind === "member" ? (
                headMember ? (
                  <div className="rounded-lg p-3 flex items-center justify-between gap-3" style={{ backgroundColor: "var(--primary-tint)" }}>
                    <p className="text-sm">
                      <span className="font-semibold" style={{ color: "var(--primary)" }}>{headMember.name_ta || headMember.name}</span>
                      <span className="text-xs text-on-surface-variant"> · {codeOf(headMember)} · moves as head</span>
                    </p>
                    <button type="button" className="text-xs font-bold" style={{ color: "var(--error)" }} onClick={() => setHeadMember(null)}>
                      Change
                    </button>
                  </div>
                ) : (
                  <>
                    <Field label="Find the head" hint="He leaves his family's card and heads the new one.">
                      <TextInput value={headSearch} placeholder="Name" onChange={(e) => setHeadSearch(e.target.value)} />
                    </Field>
                    <ul className="divide-y" style={{ borderColor: "var(--outline-variant)" }}>
                      {pickable(headQuery, headResults?.data?.rows as Member[] | undefined).map((m) => (
                        <li key={m._id}>
                          <button
                            type="button"
                            className="w-full text-left py-2 flex items-baseline gap-3"
                            onClick={() => {
                              setHeadMember(m);
                              setHeadSearch("");
                            }}
                          >
                            <span className="text-sm font-semibold" style={{ color: "var(--primary)" }}>{m.name_ta || m.name}</span>
                            <span className="text-xs text-on-surface-variant">{codeOf(m)}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )
              ) : (
                <div className="rounded-lg border p-4" style={{ borderColor: "var(--outline-variant)" }}>
                  <p className="text-xs text-on-surface-variant mb-3">
                    A new member record is created for him, as head of the new family.
                  </p>
                  <MemberFields v={headPerson} setV={setHeadPerson} compact />
                </div>
              )}

              <Field label="Family phone" hint="Optional.">
                <TextInput value={primaryPhone} inputMode="tel" onChange={(e) => setPrimaryPhone(e.target.value)} />
              </Field>
            </>
          )}
        </FormCard>

        <FormCard title="When and why">
          <Field label="Date">
            <DateInput value={effectiveOn} onValueChange={setEffectiveOn} />
          </Field>
          <Field label="Reason">
            <TextInput value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
        </FormCard>

        <FormActions
          submitting={move.isPending}
          submitLabel={`Move ${list.length} member${list.length === 1 ? "" : "s"}`}
          onCancel={() => router.push(`/families/${id}`)}
          error={error}
        />
      </form>
    </PageShell>
  );
}
