"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import SearchInput from "@/components/ui/SearchInput";

export interface FilterDef {
  key: string;
  label: string;
  options: Array<{ value: string; label: string }>;
  /**
   * Wording for the unset option. Defaults to "<label>: All", which is right
   * where absent means no narrowing. Family status is the exception — absent
   * means active, because the API defaults the census to the living parish.
   */
  unsetLabel?: string;
}

/**
 * Search and faceted filters, held in the URL.
 *
 * URL state rather than component state so a filtered list can be bookmarked,
 * shared with a colleague, and survives a back navigation — all of which
 * matter when someone is working through 1,800 families over several sittings.
 */
export default function FilterBar({
  searchPlaceholder = "Search…",
  filters = [],
  tamilSearch = true,
}: {
  searchPlaceholder?: string;
  filters?: FilterDef[];
  /** Off where the box matches machine keys rather than names — see SearchInput. */
  tamilSearch?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [term, setTerm] = useState(params.get("q") ?? "");

  // Debounce so a query does not fire on every keystroke.
  useEffect(() => {
    const id = setTimeout(() => {
      const next = new URLSearchParams(params.toString());
      // Trimmed, because the API matches on an unanchored regex: `நவீன்`
      // finds the member, `நவீன் ` with the trailing space finds nobody.
      // Committing a transliterated word leaves exactly that space behind.
      const q = term.trim();
      if (q) next.set("q", q);
      else next.delete("q");
      next.delete("page");
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }, 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term]);

  function setFilter(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const active = filters.filter((f) => params.get(f.key)).length + (params.get("q") ? 1 : 0);

  return (
    // Nothing in this row shrinks — a squeezed <select> crops its own label.
    // Past `sm` the filters scroll instead, and the search slides open over
    // them.
    //
    // The scrolling is on the filters alone rather than the whole row, because
    // `overflow-x` makes the other axis scroll too: with it on the row, the
    // Tamil suggestion list hanging below the search box was clipped by it and
    // the row scrolled itself vertically to chase the list. Only the selects
    // need to scroll, and nothing hangs out of them.
    <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-nowrap sm:items-center">
      <div
        className="search-slide relative w-full shrink-0"
        // Held open while it has a term, so what was typed stays readable
        // after the pointer leaves.
        data-open={term ? "true" : undefined}
      >
        <SearchInput
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder={searchPlaceholder}
          tamil={tamilSearch}
        />
      </div>

      {/* `py-1` because `overflow-x-auto` would otherwise clip a select's
          focus ring against the top and bottom edges. */}
      <div className="flex flex-wrap gap-2 sm:min-w-0 sm:flex-1 sm:flex-nowrap sm:overflow-x-auto sm:py-1">
        {filters.map((f) => (
          // `field-sizing-content` sizes each select to the option actually
          // showing rather than to its widest one. Anbiyam carries 47 long
          // Tamil names, so on `: All` it was 328px of a row it never needed;
          // it now rests at 128px and grows to fit whatever is chosen. The
          // filters whose options are all short are unaffected — their widest
          // option already is the `: All` label. Browsers without the
          // property keep the old intrinsic width, which is what the
          // scrolling row already copes with.
          <select
            key={f.key}
            value={params.get(f.key) ?? ""}
            onChange={(e) => setFilter(f.key, e.target.value)}
            className="shrink-0 field-sizing-content px-3 py-2.5 rounded-lg border bg-surface-container-lowest text-sm outline-none"
            style={{ borderColor: "var(--outline-variant)" }}
          >
            <option value="">{f.unsetLabel ?? `${f.label}: All`}</option>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        ))}
        {active > 0 && (
          <button
            onClick={() => {
              setTerm("");
              router.replace(pathname, { scroll: false });
            }}
            className="shrink-0 whitespace-nowrap px-3 py-2.5 rounded-lg border bg-surface-container-lowest text-sm font-medium"
            style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}
          >
            Clear ({active})
          </button>
        )}
      </div>
    </div>
  );
}
