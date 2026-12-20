"use client";

import { formatDate } from "@/lib/utils";
import type { VerifyResult } from "@/types/office";

const KIND: Record<string, string> = {
  baptism: "திருமுழுக்குச் சான்றிதழ் / Baptism certificate",
  communion: "முதல் நற்கருணைச் சான்றிதழ் / First Communion certificate",
  confirmation: "உறுதிப்பூசுதல் சான்றிதழ் / Confirmation certificate",
  marriage: "திருமணச் சான்றிதழ் / Marriage certificate",
  death: "இறப்புச் சான்றிதழ் / Death certificate",
  "letter:school_admission": "பள்ளி சேர்க்கைக் கடிதம் / School admission letter",
  "letter:parish_membership": "பங்கு உறுப்பினர் கடிதம் / Parish membership letter",
  "letter:recommendation": "பரிந்துரைக் கடிதம் / Recommendation letter",
  "letter:free_status": "திருமண சுதந்திரச் சான்று / Free-status letter",
  "letter:no_objection": "தடையின்மைக் கடிதம் / No-objection letter",
};

/** The one answer both verify pages give. The server names nobody, and neither does this. */
export default function VerifyResultCard({ result }: { result: VerifyResult }) {
  return (
    <div className="rounded-xl p-5 space-y-2 bg-surface-container-lowest shadow-sm" style={{ borderColor: result.valid ? "color-mix(in srgb, var(--success) 50%, transparent)" : "color-mix(in srgb, var(--error) 45%, transparent)" }}>
      <p className="text-lg font-bold" style={{ color: result.valid ? "var(--on-success-container)" : "var(--on-error-container)" }}>
        {result.valid ? "செல்லும் / Valid" : "செல்லாது அல்லது கண்டறியப்படவில்லை / Invalid or not found"}
      </p>
      {result.kind && (
        <dl className="grid grid-cols-[8rem_1fr] gap-y-1 text-sm">
          <dt className="text-on-surface-variant">வகை / Kind</dt><dd>{KIND[result.kind] ?? result.kind}</dd>
          <dt className="text-on-surface-variant">எண் / Number</dt><dd className="font-semibold">{result.number}</dd>
          <dt className="text-on-surface-variant">நாள் / Issued</dt><dd>{result.issued_on ? formatDate(result.issued_on) : "—"}</dd>
          <dt className="text-on-surface-variant">பங்கு / Parish</dt><dd>{result.parish_name_ta || result.parish_name}{result.parish_name_ta && result.parish_name ? ` / ${result.parish_name}` : ""}</dd>
        </dl>
      )}
    </div>
  );
}
