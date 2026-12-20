"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { verifyCertificateAction } from "@/actions/office.actions";
import VerifyResultCard from "@/components/office/VerifyResultCard";

/** Public: no sign-in. Anyone holding a printed certificate can check it here. */
export default function PublicVerifyPage() {
  const { code } = useParams<{ code: string }>();
  const q = useQuery({ queryKey: ["public-verify", code], queryFn: () => verifyCertificateAction(code), retry: false });
  const res = q.data;
  // A malformed escape in a hand-typed URL ("%E0%A") makes decodeURIComponent throw; show it as typed.
  let shown = code;
  try { shown = decodeURIComponent(code); } catch { /* keep as typed */ }
  shown = shown.toUpperCase();
  return (
    <main className="min-h-screen flex items-start justify-center p-4 sm:p-8" style={{ backgroundColor: "var(--surface)" }}>
      <div className="w-full max-w-md space-y-4">
        <h1 className="text-xl font-black" style={{ color: "var(--primary)" }}>சான்றிதழ் சரிபார்ப்பு <span className="block text-xs font-normal text-on-surface-variant">Certificate verification</span></h1>
        <p className="text-sm text-on-surface-variant">குறியீடு / Code: <b className="font-mono tracking-widest">{shown}</b></p>
        {q.isLoading && <p className="text-sm text-on-surface-variant">சரிபார்க்கிறது… / Checking…</p>}
        {res?.success && res.data && <VerifyResultCard result={res.data} />}
        {((res && !res.success) || q.isError) && (
          <p className="text-sm" style={{ color: "var(--on-error-container)" }}>{res && !res.success ? res.message : "சரிபார்க்க முடியவில்லை / Could not check"}</p>
        )}
      </div>
    </main>
  );
}
