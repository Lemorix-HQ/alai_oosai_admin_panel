"use client";

import { useRef, useState } from "react";
import Bi from "@/components/liturgy/Bi";
import { FormError } from "@/components/liturgy/shared";
import { TextInput } from "@/components/ui/Field";
import { useUploadRequestFile } from "@/hooks/useOffice";
import { formatDateTime } from "@/lib/utils";
import type { RequestFileInfo } from "@/types/office";

const kb = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/**
 * `canManage` is true for staff with `service_request.manage`: they may upload and download. A reader
 * sees the names only, since the download route is a manage route.
 */
export default function RequestFiles({ requestId, files, canManage }: { requestId: string; files: RequestFileInfo[]; canManage: boolean }) {
  const upload = useUploadRequestFile();
  const input = useRef<HTMLInputElement>(null);
  const [label, setLabel] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const file = input.current?.files?.[0];
    if (!file) return setError("கோப்பைத் தேர்ந்தெடுக்கவும் / Choose a file");
    setError(null);
    const fd = new FormData();
    fd.append("file", file);
    if (label.trim()) fd.append("label", label.trim());
    const res = await upload.mutateAsync({ id: requestId, formData: fd });
    if (!res.success) return setError(res.message);
    setLabel("");
    if (input.current) input.current.value = "";
  }

  return (
    <div className="space-y-3">
      {files.length === 0 ? (
        <p className="text-sm text-on-surface-variant">கோப்புகள் இல்லை / No files</p>
      ) : (
        <ul className="divide-y text-sm" style={{ borderColor: "var(--outline-variant)" }}>
          {files.map((f) => (
            <li key={f.id} className="py-2 flex items-center justify-between gap-3">
              <div className="min-w-0">
                {canManage ? (
                  <a href={`/api/office/requests/${requestId}/files/${f.id}`} className="font-medium underline break-all" style={{ color: "var(--primary)" }}>{f.original_name}</a>
                ) : (
                  <span className="font-medium break-all">{f.original_name}</span>
                )}
                <div className="text-[11px] text-on-surface-variant">{f.label ? `${f.label} · ` : ""}{kb(f.size)} · {formatDateTime(f.at)}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {canManage && (
        <form onSubmit={send} className="flex flex-col sm:flex-row gap-2 sm:items-end">
          <input ref={input} type="file" className="text-sm" />
          <TextInput placeholder="குறிப்புப் பெயர் / Label (optional)" value={label} onChange={(e) => setLabel(e.target.value)} className="sm:max-w-xs" />
          <button type="submit" disabled={upload.isPending} className="px-4 py-2.5 rounded-lg text-sm font-bold disabled:opacity-50" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
            {upload.isPending ? "…" : <Bi ta="பதிவேற்று" en="Upload" />}
          </button>
        </form>
      )}
      <FormError message={error} />
    </div>
  );
}
