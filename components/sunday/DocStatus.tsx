"use client";

import Link from "next/link";
import Bi from "@/components/liturgy/Bi";
import { formatDate } from "@/lib/utils";
import { useUpdatePackDoc } from "@/hooks/useSundayPack";
import type { DocState, PackDoc } from "@/src/types/sunday";

/** A document's draft/final chip, Finalise / Reopen, Print, and (for the two published ones) Publish. */
export default function DocStatus({
  sunday, doc, state, printHref, onPublish, publishing,
}: {
  sunday: string;
  doc: PackDoc;
  state: DocState | undefined;
  printHref: string;
  onPublish?: () => void;
  publishing?: boolean;
}) {
  const update = useUpdatePackDoc(sunday);
  const final = state?.status === "final";
  return (
    <div className="no-print flex flex-wrap items-center gap-2 mb-4">
      <span className="px-2.5 py-1 rounded-full text-xs font-bold" style={final ? { backgroundColor: "var(--success-container)", color: "var(--on-success-container)" } : { backgroundColor: "var(--warning-container)", color: "var(--on-warning-container)" }}>
        {final ? "இறுதி / Final" : "வரைவு / Draft"}
      </span>
      {state?.published_at && (
        <span className="text-xs text-on-surface-variant">வெளியிடப்பட்டது / Published {formatDate(state.published_at)}</span>
      )}
      <div className="flex-1" />
      <button
        type="button"
        disabled={update.isPending}
        onClick={() => update.mutate({ doc, payload: { status: final ? "draft" : "final" } })}
        className="px-3 py-1.5 rounded-lg text-xs font-bold border"
        style={{ borderColor: "var(--primary)", color: "var(--primary)" }}
      >
        {final ? <Bi ta="மீண்டும் திற" en="Reopen" /> : <Bi ta="இறுதி செய்" en="Finalise" />}
      </button>
      <Link href={printHref} className="px-3 py-1.5 rounded-lg text-xs font-bold" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
        <Bi ta="அச்சிடு" en="Print" />
      </Link>
      {onPublish && (
        <button
          type="button"
          disabled={!final || publishing}
          onClick={onPublish}
          title={final ? undefined : "இறுதி செய்த பின் / Finalise first"}
          className="px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-40"
          style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
        >
          <Bi ta="செயலியில் வெளியிடு" en="Publish to app" />
        </button>
      )}
    </div>
  );
}
