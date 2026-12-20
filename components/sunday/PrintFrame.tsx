"use client";

import PageShell from "@/components/ui/PageShell";
import Bi from "@/components/liturgy/Bi";
import { PRINT_CSS } from "./format";

/** A print page: the shell, a Print button and the print-only CSS around one document. */
export default function PrintFrame({ title, sunday, ready, children }: { title: string; sunday: string; ready: boolean; children: React.ReactNode }) {
  return (
    <PageShell
      title={title}
      breadcrumb={[{ href: `/sunday-announcements?sunday=${sunday}`, label: "ஞாயிறு ஆவணங்கள் / Sunday documents" }, { label: "அச்சிடு / Print" }]}
      action={ready ? (
        <button type="button" onClick={() => window.print()} className="no-print px-5 py-2.5 rounded-lg text-sm font-bold" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
          <Bi ta="அச்சிடு / PDF" en="Print / Save as PDF" />
        </button>
      ) : undefined}
    >
      <style>{PRINT_CSS}</style>
      {children}
    </PageShell>
  );
}
