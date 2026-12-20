"use client";

import { memberName } from "@/components/gatherings/memberName";
import type { GatheringRoster } from "@/src/types";

export type RosterFamily = GatheringRoster["families"][number];

const box = "h-5 w-5 shrink-0 accent-[var(--primary)]";

/**
 * One household on the attendance sheet: a "Whole family" box that ticks or
 * clears every member, and a row per member. Every row is at least 44px tall —
 * this is ticked with a thumb, standing, at the gathering.
 *
 * `members` is what to list (search may narrow it); the whole-family box
 * always acts on, and reports on, the full household.
 */
export default function FamilyCard({
  family,
  members,
  present,
  readOnly,
  onToggle,
  onToggleAll,
}: {
  family: RosterFamily;
  members: RosterFamily["members"];
  present: ReadonlySet<string>;
  readOnly: boolean;
  onToggle: (memberId: string) => void;
  onToggleAll: (family: RosterFamily, on: boolean) => void;
}) {
  const here = family.members.filter((m) => present.has(m._id)).length;
  const all = family.members.length > 0 && here === family.members.length;
  const some = here > 0 && !all;

  return (
    <section
      className="bg-surface-container-lowest rounded-xl border overflow-hidden"
      style={{ borderColor: "var(--outline-variant)" }}
    >
      <label
        className="flex items-center gap-3 px-4 min-h-[44px] py-2 border-b cursor-pointer"
        style={{ borderColor: "var(--outline-variant)", backgroundColor: "var(--surface)" }}
      >
        <input
          type="checkbox"
          className={box}
          checked={all}
          ref={(el) => {
            if (el) el.indeterminate = some;
          }}
          disabled={readOnly || family.members.length === 0}
          onChange={() => onToggleAll(family, !all)}
          aria-label={`Whole family ${family.family_code}`}
        />
        <span className="font-mono font-bold" style={{ color: "var(--primary)" }}>
          {family.family_code}
        </span>
        <span className="text-xs text-on-surface-variant">Whole family</span>
        <span className="ml-auto text-xs font-semibold text-on-surface-variant tabular-nums">
          {here} / {family.members.length}
        </span>
      </label>

      {family.members.length === 0 ? (
        <p className="px-4 py-3 text-sm text-on-surface-variant">No active members.</p>
      ) : (
        <ul>
          {members.map((m) => {
            const { primary, secondary } = memberName(m);
            return (
              <li key={m._id} className="border-b last:border-b-0" style={{ borderColor: "var(--outline-variant)" }}>
                <label className="flex items-center gap-3 px-4 min-h-[44px] py-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className={box}
                    checked={present.has(m._id)}
                    disabled={readOnly}
                    onChange={() => onToggle(m._id)}
                  />
                  <span className="min-w-0">
                    <span className="block text-sm break-words" style={{ color: "var(--on-surface)" }}>
                      {primary}
                    </span>
                    {secondary && (
                      <span className="block text-xs text-on-surface-variant break-words">{secondary}</span>
                    )}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
