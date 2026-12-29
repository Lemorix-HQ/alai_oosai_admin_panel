"use client";

import { useEffect, useId, useState } from "react";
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

const fieldCls = "w-full px-3 py-2.5 rounded-lg border bg-surface-container-lowest text-sm outline-none";

/**
 * The relationship line of a death certificate ("Son of ...", "Wife of ..."), chosen by the
 * office when issuing. The name starts from the register entry's father or mother, or from a
 * relation already chosen for this request; a name the user has typed is never overwritten.
 */
export default function DeathRelationPicker({
  requestId, value, onChange,
}: {
  requestId: string;
  value: DeathRelation | null;
  onChange: (r: DeathRelation) => void;
}) {
  const q = useDeathRelation(requestId);
  const noteId = useId();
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

  // Keep the page's copy equal to what is shown, with or without a suggestion. It stops once they match.
  useEffect(() => {
    if (value?.kind !== kind || value?.name !== name) onChange({ kind, name });
  }, [kind, name, value, onChange]);

  const failed = q.isError || (q.data && !q.data.success);
  const note = q.isLoading ? "பரிந்துரையை ஏற்றுகிறது… / Loading the suggested name…" : null;

  return (
    <div className="space-y-3">
      {note && <p id={noteId} className="text-xs text-on-surface-variant">{note}</p>}
      {failed && (
        <p id={noteId} role="alert" className="text-xs" style={{ color: "var(--error)" }}>
          {q.data && !q.data.success ? q.data.message : "பரிந்துரையைப் பெற முடியவில்லை; பெயரை நீங்களே தட்டச்சு செய்யலாம் / Could not load the suggestion; type the name yourself"}
        </p>
      )}
      <BField ta="உறவு" en="Relationship" required>
        <select
          className={fieldCls}
          style={{ borderColor: "var(--outline-variant)" }}
          value={kind}
          aria-describedby={note || failed ? noteId : undefined}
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
          aria-describedby={note || failed ? noteId : undefined}
          onChange={(e) => setTypedName(e.target.value)}
        />
      </BField>
      <p className="text-xs text-on-surface-variant"><Bi ta="இது சான்றிதழில் அச்சாகும் உறவு வரி" en="This prints as the relationship line on the certificate" /></p>
    </div>
  );
}
