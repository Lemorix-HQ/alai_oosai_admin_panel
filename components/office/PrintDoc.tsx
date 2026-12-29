"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import QRCode from "qrcode";
import { formatDate } from "@/lib/utils";
import type { PrintParish } from "@/types/office";

/** Only `.sheet` prints: sidebar, header and the rest of the page are hidden. Same approach as the reading sheet. */
export const DOC_PRINT_CSS = `
.sheet { font-family: "Noto Sans Tamil", "Latha", "Tamil Sangam MN", "Nirmala UI", Inter, sans-serif; }
@media print {
  @page { size: A4; margin: 18mm; }
  aside, header, .no-print { display: none !important; }
  main > div > :not(.sheet) { display: none !important; }
  main { margin: 0 !important; padding: 0 !important; min-height: 0 !important; }
  body, main > div { background: var(--surface-container-lowest) !important; }
  main > div { padding: 0 !important; min-height: 0 !important; }
  .sheet { border: 0 !important; box-shadow: none !important; padding: 0 !important; max-width: none !important; }
  .sheet-keep { break-inside: avoid; }
}
`;

const noop = () => () => {};
/** The address the browser is on. Empty on the server. */
export function useOrigin() {
  return useSyncExternalStore(noop, () => window.location.origin, () => "");
}

/** A QR code for `url` as an image data URL; empty until it is drawn. */
export function useQrDataUrl(url: string) {
  const [drawn, setDrawn] = useState<{ url: string; data: string } | null>(null);
  useEffect(() => {
    if (!url) return;
    let live = true;
    QRCode.toDataURL(url, { margin: 1, width: 240, errorCorrectionLevel: "M" })
      .then((data) => { if (live) setDrawn({ url, data }); })
      .catch(() => { if (live) setDrawn(null); });
    return () => { live = false; };
  }, [url]);
  return drawn && drawn.url === url ? drawn.data : "";
}

/** Everything below is user or parish text: it is rendered as text, never as HTML. */
export function Letterhead({ parish }: { parish: PrintParish | null }) {
  if (!parish) return null;
  const sameName = parish.name_ta && parish.name_ta === parish.name;
  return (
    <header className="text-center border-b pb-3 mb-5" style={{ borderColor: "var(--outline)" }}>
      {parish.logo && (
        // eslint-disable-next-line @next/next/no-img-element -- a parish logo URL, not an optimizable local asset
        <img src={parish.logo} alt="" className="mx-auto mb-2 h-16 w-16 object-contain" />
      )}
      <p className="text-xl font-bold">{parish.name_ta || parish.name}</p>
      {parish.name_ta && !sameName && <p className="text-sm text-on-surface">{parish.name}</p>}
      {parish.diocese && <p className="text-xs text-on-surface-variant">{parish.diocese}</p>}
      {(parish.address || parish.phone || parish.email) && (
        <p className="text-xs text-on-surface-variant">{[parish.address, parish.phone, parish.email].filter(Boolean).join(" · ")}</p>
      )}
    </header>
  );
}

/** Number, issue date, signature and seal space, and the verify code: a QR plus the code and address in plain text. */
/**
 * `verifyUrl` is the full public address, built from PANEL_URL by the print action — a certificate
 * printed from a staff laptop on localhost or an internal host must still send the reader to the
 * public panel. Without it, the address the browser is on.
 */
export function DocFooter({ issuedOn, verifyCode, verifyPath, verifyUrl: configured, signer }: { issuedOn: string; verifyCode: string; verifyPath: string; verifyUrl?: string | null; signer?: string }) {
  const origin = useOrigin();
  const verifyUrl = configured || (origin ? `${origin}${verifyPath}` : "");
  const qr = useQrDataUrl(verifyUrl);
  return (
    <footer className="sheet-keep mt-10 space-y-6">
      <div className="flex justify-between items-end gap-6 text-sm">
        <div>
          <p>வழங்கிய நாள் / Issued on: <b>{formatDate(issuedOn)}</b></p>
        </div>
        <div className="grid grid-cols-2 gap-10 text-center text-xs text-on-surface-variant">
          <div><div className="h-16 w-28 border border-dashed border-outline" /><p className="mt-1">முத்திரை / Seal</p></div>
          <div><div className="h-16 w-40 border-b border-outline" /><p className="mt-1">{signer ?? "பங்குத்தந்தை / Parish priest"}</p></div>
        </div>
      </div>
      <div className="border-t pt-2 flex items-center gap-4 text-xs text-on-surface-variant" style={{ borderColor: "var(--outline-variant)" }}>
        {qr && (
          // eslint-disable-next-line @next/next/no-img-element -- a generated data URL, nothing to optimise
          <img src={qr} alt={`QR: ${verifyUrl}`} className="h-24 w-24 shrink-0" />
        )}
        <div className="min-w-0">
          <p>சரிபார்க்க / To verify: <b className="font-mono text-sm tracking-widest">{verifyCode}</b></p>
          <p className="font-mono break-all">{verifyUrl || verifyPath}</p>
        </div>
      </div>
    </footer>
  );
}
