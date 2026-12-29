"use client";

import type { CSSProperties } from "react";
import { useOrigin, useQrDataUrl } from "@/components/office/PrintDoc";
import type { CertificateForm, FormLine } from "@/src/types/office";

/**
 * A certificate in the parish's own layout, drawn from the same CertificateForm the Word
 * download uses (the backend's certificate-docx.ts), so the two read alike: A4, the form's
 * margins and font, the heading centred and bold, each line "Label:" then the value on the
 * form's value column, the sign-off paragraphs verbatim, then a small verify QR.
 *
 * Distances arrive in twips (1/20 pt) measured from the left margin, as Word measures them.
 * Every value is rendered as text, never as HTML.
 */

/** Twips to a CSS length. */
const pt = (twips: number) => `${twips / 20}pt`;
/** Word's "single" line for Times New Roman is about 1.15 of the font size. */
const SINGLE = 1.15;
/** Word's default tab grid: every 720 twips (half an inch). Sign-off tabs snap to it. */
const DEFAULT_TAB = "0.5in";
/** A heading line that is only a dashed rule. */
const RULE = /^-+$/;

/** One form line. Inline-blocks reset text-indent, which they would otherwise inherit. */
function Line({ line, bold, justify, style }: { line: FormLine; bold: boolean; justify: boolean; style: CSSProperties }) {
  const weight = bold ? 700 : 400;
  const ind = line.indent;
  const stop = line.value_x_twips;
  // The first line starts at left - hanging; a wrapped line continues at left.
  const firstX = ind ? ind.left_twips - ind.hanging_twips : 0;
  const box: CSSProperties = { display: "inline-block", textIndent: 0, whiteSpace: "pre" };
  const para: CSSProperties = {
    ...style,
    fontWeight: weight,
    textAlign: justify ? "justify" : undefined,
    ...(ind ? { paddingLeft: pt(ind.left_twips), textIndent: pt(-ind.hanging_twips) } : {}),
  };
  // A continuation line (the second witness) has no label, so no colon either, as on the parish's form.
  const tag = line.label ? `${line.label}:` : "";
  if (stop === undefined) {
    // No tab in the form: the value runs on after the colon and a space.
    return <p style={para}>{tag}{line.value ? `${tag ? " " : ""}${line.value}` : ""}</p>;
  }
  // A hanging indent is an implicit tab stop: "Label TAB : TAB value" puts the colon on the
  // indent and the value on the form's column (mirrors certificate-docx.ts).
  if (ind && ind.left_twips < stop) {
    return (
      <p style={para}>
        <span style={{ ...box, minWidth: pt(ind.left_twips - firstX) }}>{line.label}</span>
        <span style={{ ...box, minWidth: pt(stop - ind.left_twips) }}>:</span>
        {line.value}
      </p>
    );
  }
  return (
    <p style={para}>
      <span style={{ ...box, minWidth: pt(stop - firstX), paddingRight: tag ? "0.25em" : 0 }}>{tag}</span>
      {line.value}
    </p>
  );
}

export default function CertificateSheet({
  form, verifyCode, verifyUrl: configured, verifyPath, corrected = false,
}: {
  form: CertificateForm;
  verifyCode: string;
  /** The public verify address from PANEL_URL; null falls back to this browser's origin + `verifyPath`. */
  verifyUrl: string | null;
  verifyPath?: string;
  /** The entry has corrections: the sheet says so under the sign-off. */
  corrected?: boolean;
}) {
  const origin = useOrigin();
  const verifyUrl = configured || (origin && verifyPath ? `${origin}${verifyPath}` : "");
  const qr = useQrDataUrl(verifyUrl);
  const { page } = form;
  const m = page.margin_twips;
  const bold = form.type !== "death";
  const justify = form.type === "death";
  const after = Math.round(page.space_after_pt * 20);
  const body: CSSProperties = { margin: 0, marginBottom: pt(after), lineHeight: SINGLE * page.line_spacing };
  const last = form.signoff.lines.length - 1;

  // This sheet's own page: A4 at the form's margins in print; on screen, the same page drawn as paper.
  const css = `
@media print {
  @page { size: A4; margin: ${pt(m.top)} ${pt(m.right)} ${pt(m.bottom)} ${pt(m.left)}; }
  /* Every box around the sheet, up to <html>: white, and no taller than the sheet, so nothing tints the page or adds a blank one. */
  :has(.cert-sheet) { background: var(--print-paper) !important; min-height: 0 !important; }
}
@media screen { .cert-sheet { width: 210mm; min-height: 297mm; padding: ${pt(m.top)} ${pt(m.right)} ${pt(m.bottom)} ${pt(m.left)}; } }
`;

  return (
    <article
      className="sheet cert-sheet force-light mx-auto shadow-sm"
      style={{
        fontFamily: '"Times New Roman", Times, serif',
        fontSize: `${page.font_pt}pt`,
        backgroundColor: "var(--print-paper)",
        color: "var(--print-ink)",
        boxSizing: "border-box",
      }}
    >
      <style>{css}</style>
      {form.heading.map((h, i) => (
        // A rule of dashes stays one line, clipped at the margin, rather than spilling onto a second.
        <p key={`h${i}`} style={{ margin: 0, textAlign: "center", fontWeight: 700, lineHeight: SINGLE, whiteSpace: RULE.test(h) ? "nowrap" : "pre-wrap", overflow: "hidden" }}>{h}</p>
      ))}
      {form.lines.map((l, i) => (
        <Line key={`l${i}`} line={l} bold={bold} justify={justify} style={body} />
      ))}
      {form.signoff.lines.map((t, i) => (
        <p
          key={`s${i}`}
          style={{
            ...body,
            marginTop: i === 0 && after > 0 ? pt(240) : 0,
            marginBottom: i === last ? 0 : pt(after),
            fontWeight: bold ? 700 : 400,
            whiteSpace: "pre",
            tabSize: DEFAULT_TAB,
          }}
        >
          {t}
        </p>
      ))}
      {/* The verify block (and the corrected-entry line) share one row under the sign-off, so a full form stays on one A4 page. */}
      <div className="sheet-keep" style={{ display: "flex", alignItems: "center", gap: "8pt", marginTop: "10pt", fontSize: "8pt", lineHeight: SINGLE }}>
        {qr && (
          // eslint-disable-next-line @next/next/no-img-element -- a generated data URL, nothing to optimise
          <img src={qr} alt={`QR: ${verifyUrl}`} style={{ width: "1.8cm", height: "1.8cm", flexShrink: 0 }} />
        )}
        <div style={{ minWidth: 0 }}>
          {corrected && <p style={{ margin: 0, marginBottom: "3pt", fontSize: "10pt" }}>Corrected entry</p>}
          <p style={{ margin: 0 }}>To verify: <b>{verifyCode}</b></p>
          <p style={{ margin: 0, wordBreak: "break-all" }}>{verifyUrl || verifyPath}</p>
        </div>
      </div>
    </article>
  );
}
