"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams } from "next/navigation";
import PageShell from "@/components/ui/PageShell";
import Bi from "@/components/liturgy/Bi";
import { FormError } from "@/components/liturgy/shared";
import NoAccess from "@/components/office/NoAccess";
import CertificateSheet from "@/components/office/CertificateSheet";
import { DOC_PRINT_CSS, DocFooter, Letterhead } from "@/components/office/PrintDoc";
import { CERT_TYPE } from "@/components/office/labels";
import EntryCorrections from "@/components/office/EntryCorrections";
import { useCertificateDocx, useCertificatePrint, useServiceRequest } from "@/hooks/useOffice";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import { formatDate, formatIfDate } from "@/lib/utils";

/** What a certificate says, per field, in the order a reader expects. Absent fields are skipped. */
const FIELDS: [key: string, ta: string, en: string][] = [
  ["groom_name", "மணமகன்", "Groom"], ["bride_name", "மணமகள்", "Bride"],
  ["baptismal_name", "திருமுழுக்குப் பெயர்", "Baptismal name"],
  ["date_of_birth", "பிறந்த தேதி", "Date of birth"], ["birth_place", "பிறந்த இடம்", "Place of birth"],
  ["father_name", "தந்தை", "Father"], ["mother_name", "தாய்", "Mother"],
  ["event_date", "நிகழ்வு தேதி", "Date of the sacrament"], ["place", "இடம்", "Place"],
  ["minister_name", "அருட்பணியாளர்", "Minister"],
  ["godparents", "ஞானப்பெற்றோர்", "Godparents"], ["sponsor_name", "சாட்சி", "Sponsor"],
  ["confirmation_name", "உறுதிப்பூசுதல் பெயர்", "Confirmation name"],
  ["witnesses", "சாட்சிகள்", "Witnesses"],
  ["date_of_death", "இறந்த தேதி", "Date of death"], ["burial_date", "அடக்க தேதி", "Date of burial"], ["burial_place", "அடக்க இடம்", "Place of burial"],
];
const BOOK: [key: string, ta: string, en: string][] = [
  ["register_volume", "தொகுதி", "Volume"], ["register_page", "பக்கம்", "Page"], ["entry_number", "பதிவு எண்", "Entry no."],
];

/** Every field a correction can name, so the printed list reads in words rather than column names. */
const FIELD_LABEL: Record<string, { ta: string; en: string }> = Object.fromEntries([
  ...FIELDS, ...BOOK,
  ["person_name", "பெயர் (ஆங்கிலம்)", "Name (English)"], ["person_name_ta", "பெயர் (தமிழ்)", "Name (Tamil)"],
  ["groom_parish", "மணமகன் பங்கு", "Groom's parish"], ["bride_parish", "மணமகள் பங்கு", "Bride's parish"],
  ["is_convert", "மனம்மாறியவர்", "Convert"], ["batch_year", "தொகுப்பு ஆண்டு", "Batch year"], ["cause_note", "குறிப்பு", "Note"],
].map(([k, ta, en]) => [k, { ta, en }]));
const fieldLabel = (f: string) => (FIELD_LABEL[f] ? `${FIELD_LABEL[f].ta} / ${FIELD_LABEL[f].en}` : f);

/** What a marginal note records — the server sends the annotation's `type` as stored. */
const NOTE_TYPE: Record<string, { ta: string; en: string }> = {
  confirmation: { ta: "உறுதிப்பூசுதல்", en: "Confirmation" },
  marriage: { ta: "திருமணம்", en: "Marriage" },
  ordination: { ta: "குருப்பட்டம்", en: "Ordination" },
  religious_profession: { ta: "துறவற வார்த்தைப்பாடு", en: "Religious profession" },
  death: { ta: "இறப்பு", en: "Death" },
  nullity: { ta: "திருமண செல்லாமை அறிவிப்பு", en: "Declaration of nullity" },
};
const noteType = (t: string) => (NOTE_TYPE[t] ? `${NOTE_TYPE[t].ta} / ${NOTE_TYPE[t].en}` : t);

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
const same = (a: string | null, b: string | null) => (a ?? "").replace(/\s+/g, " ").toLowerCase() === (b ?? "").replace(/\s+/g, " ").toLowerCase();

const show = (v: unknown) => (Array.isArray(v) ? v.map(String).join(", ") : formatIfDate(v));

const DOCX_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
/** Hand the browser a file built from base64, under the server's filename. */
function saveBase64(filename: string, base64: string) {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([bytes], { type: DOCX_TYPE }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Some browsers start the download after click() returns; revoking at once can cancel it.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function CertificatePrintPage() {
  const { id } = useParams<{ id: string }>();
  const { can } = useSession();
  const allowed = can(P.service.manage);
  const { data: res, isLoading } = useCertificatePrint(id, allowed);
  const { data: reqRes } = useServiceRequest(id, allowed);
  const docx = useCertificateDocx();
  const [docxError, setDocxError] = useState<string | null>(null);
  const reqStatus = reqRes?.data?.status;
  const rawEntryId = (reqRes?.data as { details?: { register_entry_id?: unknown } } | undefined)?.details?.register_entry_id;
  const entryId = rawEntryId ? String(rawEntryId) : undefined;
  const closed = reqStatus === "cancelled" || reqStatus === "rejected";
  const title = "சான்றிதழ் அச்சு / Certificate print";
  if (!allowed) return <NoAccess title={title} />;
  const c = res?.data;
  const failed = res && !res.success;
  const kind = c ? CERT_TYPE[c.certificate.type === "communion" ? "first_communion" : c.certificate.type] : null;
  const entry = (c?.entry ?? {}) as Record<string, unknown>;
  // The certificate is copied from the register, so the register's own name is the name it certifies.
  // The census name is printed only when it differs, labelled as such.
  const regTa = str(entry.person_name_ta);
  const regEn = str(entry.person_name);
  const censusTa = c?.subject ? str(c.subject.name_ta) : null;
  const censusEn = c?.subject ? str(c.subject.name) : null;
  const censusDiffers = Boolean((censusTa || censusEn) && (regTa || regEn)) && !(
    (censusTa && (same(censusTa, regTa) || same(censusTa, regEn))) || (censusEn && (same(censusEn, regEn) || same(censusEn, regTa)))
  );
  const nameTa = regTa ?? (regEn ? null : censusTa);
  const nameEn = regEn ?? (regTa ? null : censusEn);
  const form = c?.form ?? null;
  const downloadWord = () => {
    setDocxError(null);
    docx.mutate(id, {
      onSuccess: (r) => {
        if (r.success && r.data) saveBase64(r.data.filename, r.data.base64);
        else setDocxError(r.message || "Word கோப்பை உருவாக்க முடியவில்லை / Could not make the Word file");
      },
      onError: () => setDocxError("Word கோப்பை உருவாக்க முடியவில்லை / Could not make the Word file"),
    });
  };
  const present = (rows: typeof FIELDS) => rows.filter(([k]) => entry[k] !== undefined && entry[k] !== null && entry[k] !== "" && !(Array.isArray(entry[k]) && (entry[k] as unknown[]).length === 0));

  return (
    <PageShell
      title={title}
      breadcrumb={[{ href: "/office", label: "கோரிக்கைகள் / Queue" }, { href: `/office/${id}/certificate`, label: "சான்றிதழ் / Certificate" }, { label: "அச்சு / Print" }]}
      action={c && !c.certificate.revoked && !closed ? (
        <div className="no-print flex flex-wrap gap-2">
          <button type="button" aria-label="அச்சிடு / Print / Save as PDF" onClick={() => window.print()} className="px-5 py-2.5 rounded-lg text-sm font-bold" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
            <Bi ta="அச்சிடு" en="Print / Save as PDF" />
          </button>
          {form && (
            <button type="button" aria-label="Word பதிவிறக்கம் / Download Word" onClick={downloadWord} disabled={docx.isPending} className="px-5 py-2.5 rounded-lg text-sm font-bold border border-outline text-on-surface disabled:opacity-60">
              <Bi ta={docx.isPending ? "உருவாக்குகிறது…" : "Word பதிவிறக்கம்"} en="Download Word" />
            </button>
          )}
        </div>
      ) : undefined}
    >
      <style>{DOC_PRINT_CSS}</style>
      {isLoading && <p className="text-sm text-on-surface-variant">…</p>}
      {failed && <FormError message={res.message || "ஏற்ற முடியவில்லை / Could not load"} />}
      {c && c.certificate.revoked && (
        <div className="no-print rounded-lg p-3 mb-4 text-sm" style={{ backgroundColor: "var(--error-container)", color: "var(--on-error-container)" }}>
          <b><Bi ta="இந்தச் சான்றிதழ் ரத்து செய்யப்பட்டது; அச்சிட வேண்டாம்" en="This certificate is revoked; do not print it" /></b>
          {c.certificate.revoked_reason && <p>{c.certificate.revoked_reason}</p>}
          <Link href={`/office/${id}/certificate`} className="underline">பக்கத்துக்குத் திரும்பு / Back</Link>
        </div>
      )}
      {c && closed && !c.certificate.revoked && (
        <div className="no-print rounded-lg p-3 mb-4 text-sm" style={{ backgroundColor: "var(--error-container)", color: "var(--on-error-container)" }}>
          <b><Bi ta={reqStatus === "cancelled" ? "இந்தக் கோரிக்கை ரத்து செய்யப்பட்டது; அச்சிட வேண்டாம்" : "இந்தக் கோரிக்கை நிராகரிக்கப்பட்டது; அச்சிட வேண்டாம்"} en={reqStatus === "cancelled" ? "This request was cancelled; do not print it" : "This request was rejected; do not print it"} /></b>
          <Link href={`/office/${id}/certificate`} className="underline">பக்கத்துக்குத் திரும்பு / Back</Link>
        </div>
      )}
      {c && c.legacy && <p className="no-print text-xs text-on-warning-container mb-3">பதிவின் தற்போதைய நிலையிலிருந்து மீளமைக்கப்பட்டது / Rebuilt from the live entry (issued before snapshots)</p>}
      {docxError && <div className="no-print mb-3"><FormError message={docxError} /></div>}
      {c && entryId && <div className="no-print mb-3"><EntryCorrections entryId={entryId} mode="warning" issued warnings={c.warnings ?? []} openCorrections={c.open_corrections ?? []} /></div>}
      {c && form && c.entry && (c.entry as Record<string, unknown>).legacy != null && (
        <p className="no-print text-xs text-on-surface-variant mb-3">
          <Bi ta="பழைய தரவுத்தளத்திலிருந்து இறக்குமதி செய்யப்பட்ட பதிவு" en="Entry imported from the old database" />
        </p>
      )}
      {c && !c.certificate.revoked && form && (
        <CertificateSheet
          form={form}
          verifyCode={c.certificate.verify_code}
          verifyUrl={c.certificate.verify_url ?? null}
          verifyPath={c.certificate.verify_path}
        />
      )}
      {c && !c.certificate.revoked && form && (c.marginal_notes.length > 0 || c.corrections.length > 0) && (
        <div className="no-print max-w-3xl mx-auto mt-6 bg-surface-container-lowest rounded-xl p-6 shadow-sm">
          {c.marginal_notes.length > 0 && (
            <section>
              <h3 className="font-bold text-sm border-b pb-1 mb-1" style={{ borderColor: "var(--outline-variant)" }}>ஓரக் குறிப்புகள் / Marginal notes</h3>
              <ul className="text-sm space-y-1">
                {c.marginal_notes.map((n, i) => (
                  <li key={i}>{[noteType(n.type), n.date && formatDate(n.date), n.place, n.detail].filter(Boolean).join(" — ")}</li>
                ))}
              </ul>
            </section>
          )}
          {c.corrections.length > 0 && (
            <section className={c.marginal_notes.length > 0 ? "mt-5" : ""}>
              <h3 className="font-bold text-sm border-b pb-1 mb-1" style={{ borderColor: "var(--outline-variant)" }}>திருத்தங்கள் / Corrections to the register entry</h3>
              <p className="text-xs text-on-surface-variant mb-1">மேலே உள்ள மதிப்புகளில் இத்திருத்தங்கள் சேர்க்கப்பட்டுள்ளன. / The values above already include these corrections.</p>
              <ul className="text-sm space-y-1">
                {c.corrections.map((x, i) => (
                  <li key={i}>
                    {fieldLabel(x.field)}: {x.old_value != null ? `${show(x.old_value)} → ` : ""}{show(x.new_value ?? "—")}
                    {x.reason ? ` (${x.reason})` : ""}{x.corrected_at ? ` · ${formatDate(x.corrected_at)}` : ""}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
      {c && !c.certificate.revoked && !form && (
        <article className="force-light sheet bg-surface-container-lowest rounded-xl p-8 max-w-3xl mx-auto shadow-sm">
          <Letterhead parish={c.parish} />
          <div className="text-center mb-5">
            <h2 className="text-2xl font-bold">{kind?.ta ?? c.certificate.type} சான்றிதழ்</h2>
            <p className="text-sm text-on-surface-variant">{kind?.en ?? c.certificate.type} certificate</p>
            <p className="mt-1 text-sm">எண் / No.: <b>{c.certificate.number}</b></p>
          </div>

          {(nameTa || nameEn) && (
            <div className="text-center mb-4">
              {nameTa && <p className="text-lg font-bold">{nameTa}</p>}
              {nameEn && <p className="text-base">{nameEn}</p>}
              {censusDiffers && (
                <p className="text-xs text-on-surface-variant mt-1">
                  பங்குப் பதிவேட்டில் (குடும்பக் கணக்கெடுப்பு) உள்ள பெயர் / Name in the parish census: {[censusTa, censusEn].filter(Boolean).join(" / ")}
                </p>
              )}
            </div>
          )}
          <dl className="grid grid-cols-[11rem_1fr] gap-x-4 gap-y-1.5 text-sm">
            {present(FIELDS).map(([k, ta, en]) => (
              <div key={k} className="contents"><dt className="text-on-surface-variant">{ta} / {en}</dt><dd className="font-medium break-words">{show(entry[k])}</dd></div>
            ))}
            {present(BOOK).length > 0 && (
              <div className="contents"><dt className="text-on-surface-variant">பதிவேடு / Register</dt>
                <dd className="font-medium">{present(BOOK).map(([k, ta, en]) => `${ta} / ${en} ${String(entry[k])}`).join(" · ")}</dd></div>
            )}
          </dl>

          {c.marginal_notes.length > 0 && (
            <section className="sheet-keep mt-5">
              <h3 className="font-bold text-sm border-b pb-1 mb-1" style={{ borderColor: "var(--outline-variant)" }}>ஓரக் குறிப்புகள் / Marginal notes</h3>
              <ul className="text-sm space-y-1">
                {c.marginal_notes.map((n, i) => (
                  <li key={i}>{[noteType(n.type), n.date && formatDate(n.date), n.place, n.detail].filter(Boolean).join(" — ")}</li>
                ))}
              </ul>
            </section>
          )}

          {c.corrections.length > 0 && (
            <section className="sheet-keep mt-5">
              <h3 className="font-bold text-sm border-b pb-1 mb-1" style={{ borderColor: "var(--outline-variant)" }}>திருத்தங்கள் / Corrections to the register entry</h3>
              <p className="text-xs text-on-surface-variant mb-1">மேலே உள்ள மதிப்புகளில் இத்திருத்தங்கள் சேர்க்கப்பட்டுள்ளன. / The values above already include these corrections.</p>
              <ul className="text-sm space-y-1">
                {c.corrections.map((x, i) => (
                  <li key={i}>
                    {fieldLabel(x.field)}: {x.old_value != null ? `${show(x.old_value)} → ` : ""}{show(x.new_value ?? "—")}
                    {x.reason ? ` (${x.reason})` : ""}{x.corrected_at ? ` · ${formatDate(x.corrected_at)}` : ""}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {c.marriage_validity && (
            <p className="sheet-keep mt-5 text-sm">
              திருமணத்திற்காக வழங்கப்பட்டது; {formatDate(c.marriage_validity.until)} வரை செல்லும் ({c.marriage_validity.months} மாதங்கள்).
              <span className="block text-xs text-on-surface-variant">Issued for marriage; valid for {c.marriage_validity.months} months, until {formatDate(c.marriage_validity.until)}.</span>
            </p>
          )}
          {c.certificate.issued_to && <p className="mt-4 text-xs text-on-surface-variant">பெற்றவர் / Issued to: {c.certificate.issued_to}</p>}

          <DocFooter issuedOn={c.certificate.issued_on} verifyCode={c.certificate.verify_code} verifyPath={c.certificate.verify_path} verifyUrl={c.certificate.verify_url} />
        </article>
      )}
    </PageShell>
  );
}
