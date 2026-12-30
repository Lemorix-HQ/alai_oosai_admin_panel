"use client";

import { Children, cloneElement, isValidElement, useId } from "react";
import { LangBadge, type FieldLang } from "@/components/ui/Field";
import Bi from "./Bi";

/** Tamil script block. English-only text in a Tamil field is refused before it is sent. */
export const TAMIL_RE = /[஀-௿]/;
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
export const NOT_TAMIL = "தமிழில் எழுதவும் / Write in Tamil";
export const NO_REASON_WARNING = "கருத்து வகை தேர்ந்தெடுக்கவும் / Choose at least one reason";

/** Sunday = 0, matching the API. */
export const WEEKDAYS_TA = ["ஞாயிறு", "திங்கள்", "செவ்வாய்", "புதன்", "வியாழன்", "வெள்ளி", "சனி"];
export const WEEKDAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Week of the month for a monthly Mass: 1-4, or -1 for the last. */
export const WEEKS_OF_MONTH: { value: number; ta: string; en: string }[] = [
  { value: 1, ta: "முதல்", en: "First" },
  { value: 2, ta: "இரண்டாம்", en: "Second" },
  { value: 3, ta: "மூன்றாம்", en: "Third" },
  { value: 4, ta: "நான்காம்", en: "Fourth" },
  { value: -1, ta: "கடைசி", en: "Last" },
];

/** "மாதத்தின் முதல் வெள்ளி / First Friday of the month" for a monthly row. */
export function monthlyRuleLabel(week: number | null | undefined, weekday: number): string {
  const w = WEEKS_OF_MONTH.find((x) => x.value === week);
  return w ? `மாதத்தின் ${w.ta} ${WEEKDAYS_TA[weekday]} / ${w.en} ${WEEKDAYS_EN[weekday]} of the month` : "";
}

/** Weekday (0-6) of a yyyy-mm-dd date, or null when it is not a complete date. */
export function weekdayOf(iso: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  return new Date(`${iso}T00:00:00`).getDay();
}

/** A bilingual field: Tamil label first, English beneath, with the language badge. */
export function BField({
  ta, en, required, error, hint, lang, children,
}: {
  ta: string; en: string; required?: boolean; error?: string | null; hint?: string; lang?: FieldLang; children: React.ReactNode;
}) {
  const id = useId();
  // Wire the label to the one input it names; a plain wrapper (a checkbox list) has no single target.
  const only = Children.count(children) === 1 && isValidElement<{ id?: string; "aria-invalid"?: boolean; "aria-describedby"?: string }>(children) && typeof children.type !== "string" ? children : null;
  const inputId = only ? only.props.id ?? id : undefined;
  const errId = inputId ? `${inputId}-error` : undefined;
  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="flex items-start gap-1.5 text-xs font-bold tracking-wider" style={{ color: "var(--on-surface-variant)" }}>
        <Bi ta={ta + (required ? " *" : "")} en={en} />
        {lang && <LangBadge lang={lang} />}
      </label>
      {only ? cloneElement(only, error ? { id: inputId, "aria-invalid": true, "aria-describedby": errId } : { id: inputId }) : children}
      {hint && !error && <p className="text-xs text-on-surface-variant">{hint}</p>}
      {error && <p id={errId} role="alert" className="text-xs font-medium" style={{ color: "var(--error)" }}>{error}</p>}
    </div>
  );
}

/** Active / inactive pill text, bilingual. */
export function ActiveToggleButton({ active, busy, onClick }: { active: boolean; busy?: boolean; onClick: () => void }) {
  // `busy` is for the row being toggled only; callers pass their own row's state.
  return (
    <button
      type="button"
      disabled={busy}
      onClick={onClick}
      className="px-3 py-1.5 rounded-lg border text-xs font-semibold disabled:opacity-50"
      style={{ borderColor: "var(--outline-variant)", color: "var(--on-surface-variant)" }}
    >
      {active ? <Bi ta="முடக்கு" en="Deactivate" /> : <Bi ta="செயல்படுத்து" en="Activate" />}
    </button>
  );
}

export function EditButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="px-3 py-1.5 rounded-lg border text-xs font-semibold"
      style={{ borderColor: "var(--outline-variant)", color: "var(--primary)" }}
    >
      <Bi ta="திருத்து" en="Edit" />
    </button>
  );
}

export function FormButtons({ busy, onClose }: { busy: boolean; onClose: () => void }) {
  return (
    <div className="flex gap-2 justify-end pt-2">
      <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-lg border bg-surface-container-lowest text-sm font-medium" style={{ borderColor: "var(--outline-variant)" }}>
        <Bi ta="மூடு" en="Close" />
      </button>
      <button type="submit" disabled={busy} className="px-5 py-2.5 rounded-lg text-sm font-bold disabled:opacity-50" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
        {busy ? "…" : <Bi ta="சேமி" en="Save" />}
      </button>
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return <p role="alert" className="text-sm px-3 py-2 rounded-lg" style={{ backgroundColor: "var(--error-container)", color: "var(--on-error-container)" }}>{message}</p>;
}

/** Empty string → undefined; otherwise a trimmed value. */
/** On edit an emptied box must send "" so the server clears the field; on create it is simply left out. */
export const optEdit = (s: string, editing: boolean) => (s.trim() ? s.trim() : editing ? "" : undefined);
export const opt = (s: string) => (s.trim() ? s.trim() : undefined);
/** "" → null (unlimited), otherwise an integer. */
export const optInt = (s: string) => (s.trim() === "" ? null : Number(s));
