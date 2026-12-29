"use client";

import { useEffect, useState } from "react";
import Bi from "@/components/liturgy/Bi";
import { BField } from "@/components/liturgy/shared";
import { useDeathRelation } from "@/hooks/useOffice";
import type { DeathRelation } from "@/types/office";

const KINDS: { value: DeathRelation["kind"]; ta: string; en: string }[] = [
  { value: "father", ta: "தந்தை", en: "Father" },
  { value: "mother", ta: "தாய்", en: "Mother" },
  { value: "husband", ta: "கணவர்", en: "Husband" },
  { value: "wife", ta: "மனைவி", en: "Wife" },
];

const fieldCls = "w-full px-3 py-2.5 rounded-lg border bg-surface-container-lowest text-sm outline-none disabled:opacity-50";

/**
 * The relationship line of a death certificate ("Son of ...", "Wife of ..."), chosen by the
 * office when issuing. The name starts from the register entry's father or mother, or from a
 * relation already chosen for this request; a name the user has typed is never overwritten.
 */
export default function DeathRelationPicker({
  requestId, value, onChange, disabled = false,
}: {
  requestId: string;
  value: DeathRelation | null;
  onChange: (r: DeathRelation) => void;
  disabled?: boolean;
}) {
  const q = useDeathRelation(requestId);
  const info = q.data?.data;
  const [pickedKind, setPickedKind] = useState<DeathRelation["kind"] | null>(null);
  const [typedName, setTypedName] = useState<string | null>(null);

  const kind = pickedKind ?? info?.relation?.kind ?? "father";
  const suggested =
    info?.relation?.kind === kind ? info.relation.name
    : kind === "father" ? info?.entry_father ?? ""
    : kind === "mother" ? info?.entry_mother ?? ""
    : "";
  const name = typedName ?? suggested;

  // Tell the page the starting choice once the suggestion has loaded.
  useEffect(() => {
    if (info && (value?.kind !== kind || value?.name !== name)) onChange({ kind, name });
  }, [info, kind, name, value, onChange]);

  return (
    <div className="space-y-3">
      {q.data && !q.data.success && <p className="text-xs" style={{ color: "var(--error)" }}>{q.data.message}</p>}
      <BField ta="உறவு" en="Relationship" required>
        <select
          className={fieldCls}
          style={{ borderColor: "var(--outline-variant)" }}
          value={kind}
          disabled={disabled}
          onChange={(e) => setPickedKind(e.target.value as DeathRelation["kind"])}
        >
          {KINDS.map((k) => <option key={k.value} value={k.value}>{`${k.ta} / ${k.en}`}</option>)}
        </select>
      </BField>
      <BField ta="பெயர்" en="Name" required>
        <input
          type="text"
          className={fieldCls}
          style={{ borderColor: "var(--outline-variant)" }}
          maxLength={200}
          value={name}
          disabled={disabled}
          onChange={(e) => setTypedName(e.target.value)}
        />
      </BField>
      <p className="text-xs text-on-surface-variant"><Bi ta="இது சான்றிதழில் அச்சாகும் உறவு வரி" en="This prints as the relationship line on the certificate" /></p>
    </div>
  );
}
