"use client";

import type { CSSProperties } from "react";
import { useOrigin, useQrDataUrl } from "@/components/office/PrintDoc";
import type { CertificateForm, FormLine } from "@/src/types/office";

/**
 * A certificate in the parish's own layout, drawn from the same CertificateForm the Word
 * download uses (the backend's certificate-docx.ts), so the two read alike: A4, the form's
 * margins and font; the heading lines centred, weighted and sized per heading_format; each line
 * as the Word file writes it (see Line: the colon on its column or attached to the label, the
 * value on its column or inline, a split label's first part on its own line above); the
 * sign-off paragraphs verbatim with their space above; "Corrected entry" and the footer notes
 * (the marriage validity) under them; then a small verify QR (in the bottom
 * margin when printed).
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
/** Twips from the page's bottom edge to the verify footer, as in certificate-docx.ts. */
const FOOTER_DISTANCE = 150;
/** A heading line that is only a dashed rule. */
const RULE = /^-+$/;
/**
 * The least space between a label (or colon) and what follows. Small on purpose: the forms have
 * labels that end within 1–2 pt of their colon column ("Minister of the Ceremony", "Child's
 * Christian Name"), and those colons must still land exactly on the column.
 */
const GAP = "1pt";

/**
 * One form line, as certificate-docx.ts writes it: `Label TAB : TAB value` with the colon on
 * `colon_x_twips` and the value on `value_x_twips`; the colon attached to the label (`Label:` or,
 * with `colon_space`, `Label :`) when there is no colon column; the value inline after a space when
 * there is no value column; and no colon at all on a blank-label line. Tab stops are drawn as
 * inline-blocks wide enough to reach the stop (they reset text-indent, which they would otherwise
 * inherit). `space_before_twips` is padding, not margin, so it adds to the line above's space
 * after instead of collapsing into it.
 */
function Line(props: { line: FormLine; bold: boolean; justify: boolean; style: CSSProperties }) {
  const { line, bold, justify, style } = props;
  if (!line.pre_label) return <LineBody {...props} />;
  // A label the file splits over two paragraphs: the first part on its own line (same weight and
  // spacing, no colon, no value), carrying the line's space above, as certificate-docx.ts writes it.
  return (
    <>
      <p style={{ ...style, fontWeight: bold ? 700 : 400, textAlign: justify ? "justify" : undefined, ...(line.space_before_twips ? { paddingTop: pt(line.space_before_twips) } : {}) }}>
        {line.pre_label}
      </p>
      <LineBody {...props} />
    </>
  );
}

function LineBody({ line, bold, justify, style }: { line: FormLine; bold: boolean; justify: boolean; style: CSSProperties }) {
  const ind = line.indent;
  const valueX = line.value_x_twips;
  const colonX = line.colon_x_twips;
  // The first line starts at left - hanging; a wrapped line continues at left.
  const firstX = ind ? ind.left_twips - ind.hanging_twips : 0;
  // border-box: the gap counts inside the minimum width, so a label that fits puts what follows
  // exactly on the stop, and one that overflows still keeps the gap before it.
  const box = (to: number, from: number, gap = "0"): CSSProperties => ({
    display: "inline-block", textIndent: 0, whiteSpace: "pre", boxSizing: "border-box", paddingRight: gap, minWidth: pt(Math.max(0, to - from)),
  });
  const para: CSSProperties = {
    ...style,
    fontWeight: bold ? 700 : 400,
    textAlign: justify ? "justify" : undefined,
    ...(line.space_before_twips && !line.pre_label ? { paddingTop: pt(line.space_before_twips) } : {}),
    ...(ind ? { paddingLeft: pt(ind.left_twips), textIndent: pt(-ind.hanging_twips) } : {}),
  };
  if (!line.label) {
    // A continuation line (the second witness): a tab to the value column, no colon.
    return <p style={para}>{valueX !== undefined && <span style={box(valueX, firstX)} />}{line.value}</p>;
  }
  if (colonX !== undefined) {
    return (
      <p style={para}>
        <span style={box(colonX, firstX, GAP)}>{line.label}</span>
        {valueX !== undefined
          ? <span style={box(valueX, colonX, GAP)}>:</span>
          : `:${line.value ? " " : ""}`}
        {line.value}
      </p>
    );
  }
  const tag = `${line.label}${line.colon_space ? " " : ""}:`;
  if (valueX === undefined) return <p style={para}>{tag}{line.value ? ` ${line.value}` : ""}</p>;
  return (
    <p style={para}>
      <span style={box(valueX, firstX, GAP)}>{tag}</span>
      {line.value}
    </p>
  );
}

export default function CertificateSheet({
  form, verifyCode, verifyUrl: configured, verifyPath,
}: {
  form: CertificateForm;
  verifyCode: string;
  /** The public verify address from PANEL_URL; null falls back to this browser's origin + `verifyPath`. */
  verifyUrl: string | null;
  verifyPath?: string;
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
  // Under the sign-off, as certificate-docx.ts writes them: "Corrected entry", then the footer notes.
  const notes = [...(form.corrected ? ["Corrected entry"] : []), ...(form.footer_notes ?? [])];
  // In print the verify block sits in the bottom margin, as the Word file's footer does: the QR is sized
  // as certificate-docx.ts sizes it (56–83 px of 15 twips), and the footer grows when the margin is smaller.
  const room = m.bottom - FOOTER_DISTANCE;
  const qrTw = Math.max(56, Math.min(83, Math.floor((room - 140) / 15))) * 15;
  const footerTw = Math.max(room, qrTw + 40);

  // This sheet's own page: A4 at the form's margins in print; on screen, the same page drawn as paper.
  const css = `
@media print {
  @page { size: A4; margin: ${pt(m.top)} ${pt(m.right)} ${pt(FOOTER_DISTANCE)} ${pt(m.left)}; }
  .sheet.cert-sheet { padding-bottom: ${pt(footerTw)} !important; }
  .cert-verify { position: fixed; left: 0; right: 0; bottom: 0; height: ${pt(footerTw)}; margin: 0 !important; }
  .cert-verify img { width: ${pt(qrTw)} !important; height: ${pt(qrTw)} !important; }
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
      {form.heading.map((h, i) => {
        const f = form.heading_format?.[i] ?? { bold: true };
        return (
          // Weight and size per heading_format. A rule of dashes stays one line, clipped at the margin, rather than spilling onto a second.
          <p
            key={`h${i}`}
            style={{
              margin: 0, textAlign: "center", fontWeight: f.bold ? 700 : 400, fontSize: f.font_pt ? `${f.font_pt}pt` : undefined,
              lineHeight: SINGLE, whiteSpace: RULE.test(h) ? "nowrap" : "pre-wrap", overflow: "hidden",
            }}
          >
            {h}
          </p>
        );
      })}
      {form.lines.map((l, i) => (
        <Line key={`l${i}`} line={l} bold={bold} justify={justify} style={body} />
      ))}
      {form.signoff.lines.map((t, i) => (
        <p
          key={`s${i}`}
          style={{
            ...body,
            // Padding, so it adds to the last line's space after rather than collapsing into it.
            paddingTop: pt(form.signoff.space_before_twips?.[i] ?? 0),
            marginBottom: i === last ? 0 : pt(after),
            fontWeight: bold ? 700 : 400,
            whiteSpace: "pre",
            tabSize: DEFAULT_TAB,
          }}
        >
          {t}
        </p>
      ))}
      {notes.map((t, i) => (
        // 10 pt regular with 6 pt above, single-spaced, as the Word file sets them.
        <p key={`n${i}`} style={{ margin: 0, paddingTop: pt(120), fontSize: "10pt", fontWeight: 400, lineHeight: SINGLE }}>{t}</p>
      ))}
      {/* The verify block: under the sign-off on screen, in the bottom margin in print. */}
      <div className="cert-verify sheet-keep" style={{ display: "flex", alignItems: "center", gap: "8pt", marginTop: "10pt", fontSize: "8pt", lineHeight: SINGLE }}>
        {qr && (
          // eslint-disable-next-line @next/next/no-img-element -- a generated data URL, nothing to optimise
          <img src={qr} alt={`QR: ${verifyUrl}`} style={{ width: "1.8cm", height: "1.8cm", flexShrink: 0 }} />
        )}
        <div style={{ minWidth: 0 }}>
          <p style={{ margin: 0 }}>To verify: <b>{verifyCode}</b></p>
          <p style={{ margin: 0, wordBreak: "break-all" }}>{verifyUrl || verifyPath}</p>
        </div>
      </div>
    </article>
  );
}
