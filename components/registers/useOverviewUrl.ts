"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { REGISTER_ISSUES, type RegisterIssue, type RegisterType } from "@/types/office";

export type OverviewTab = "overview" | "search";

export interface OverviewUrl {
  tab: OverviewTab;
  from?: string;
  to?: string;
  year?: string;
  type?: RegisterType;
  month?: string;
  issue?: RegisterIssue;
}

const KEYS = ["tab", "from", "to", "year", "type", "month", "issue"] as const;
const TYPES: RegisterType[] = ["baptism", "communion", "confirmation", "marriage", "death"];

/** The overview's state lives in the URL: ?tab=&from=&to=&year=&type=&month=&issue=. Overview is the default tab. */
export function useOverviewUrl() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const rawType = params.get("type");
  const rawIssue = params.get("issue");
  const value: OverviewUrl = {
    tab: params.get("tab") === "search" ? "search" : "overview",
    from: params.get("from") || undefined,
    to: params.get("to") || undefined,
    year: params.get("year") || undefined,
    type: TYPES.includes(rawType as RegisterType) ? (rawType as RegisterType) : undefined,
    month: params.get("month") || undefined,
    issue: REGISTER_ISSUES.includes(rawIssue as RegisterIssue) ? (rawIssue as RegisterIssue) : undefined,
  };

  const paramString = params.toString();
  const set = useCallback(
    (next: Partial<OverviewUrl>, opts?: { push?: boolean }) => {
      const sp = new URLSearchParams(paramString);
      for (const k of KEYS) {
        if (!(k in next)) continue;
        const v = next[k];
        // The default tab is not written; an empty value removes the key.
        if (v === undefined || v === "" || (k === "tab" && v === "overview")) sp.delete(k);
        else sp.set(k, String(v));
      }
      const qs = sp.toString();
      const href = qs ? `${pathname}?${qs}` : pathname;
      // A tab change or a click-through is a step the Back button should undo; a range or year tweak is not.
      if (opts?.push || "tab" in next) router.push(href, { scroll: false });
      else router.replace(href, { scroll: false });
    },
    [router, pathname, paramString],
  );

  return { ...value, set };
}
