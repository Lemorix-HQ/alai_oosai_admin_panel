/** The Tamil Unicode block. */
const TAMIL = /[஀-௿]/;

/**
 * Which name to show first, decided by **script**, not by column.
 *
 * The seeded census holds most members' Tamil name in `name` with `name_ta`
 * null, while a member added on the staff form may carry English in `name` and
 * Tamil in `name_ta`. Reading the columns would show English first for one and
 * Tamil first for the other; reading the script shows Tamil first for both.
 * Same intent as `namesOf()` in `components/self-service/HouseholdMemberFields.tsx`.
 */
export function memberName(m: { name: string; name_ta?: string | null }): {
  primary: string;
  secondary?: string;
} {
  const names = [m.name_ta, m.name]
    .map((s) => (s ?? "").trim())
    .filter((s) => s.length > 0);
  const tamil = names.find((s) => TAMIL.test(s));
  const other = names.find((s) => !TAMIL.test(s));

  if (!tamil) return { primary: other ?? "" };
  return other && other !== tamil ? { primary: tamil, secondary: other } : { primary: tamil };
}
