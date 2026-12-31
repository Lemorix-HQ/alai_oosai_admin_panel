import type { LookupRow } from "@/actions/lookups.actions";

/** The place a school or college row sits in, as text; null for every other list. */
function placeNameOf(row: LookupRow): string | null {
  const p = (row as { place_name?: string | null }).place_name;
  return typeof p === "string" && p.trim() ? p.trim() : null;
}

/**
 * How a row reads in a dropdown and once picked: Tamil name first, and for a
 * school or college "— place" after it, because one name is shared by branches
 * in different towns.
 */
export function lookupDisplay(row: LookupRow): string {
  const name = row.name_ta || row.name;
  const place = placeNameOf(row);
  return place ? `${name} — ${place}` : name;
}

/**
 * What picking a school or college puts in the Place field: that row's own
 * place, or nothing when the row has none (the household fills it in).
 */
export function placeFromRow(row?: LookupRow): { place_id: string | null; place_label: string | null } {
  const id = row ? (row as { place_id?: unknown }).place_id : null;
  const place = row ? placeNameOf(row) : null;
  return typeof id === "string" && id && place
    ? { place_id: id, place_label: place }
    : { place_id: null, place_label: null };
}
