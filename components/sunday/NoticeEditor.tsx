"use client";

import { useState } from "react";
import Bi from "@/components/liturgy/Bi";
import { FormError, NOT_TAMIL, TAMIL_RE } from "@/components/liturgy/shared";
import { DateInput, TamilTextArea } from "@/components/ui/Field";
import { formatDate } from "@/lib/utils";
import { useChurches } from "@/hooks/useChurches";
import {
  useCreateNotice, useDismissSuggestion, useNotices, useRemoveNotice, useSuggestions, useUpdateNotice,
} from "@/hooks/useSundayPack";
import type { SundayNotice } from "@/src/types/sunday";
import { isSunday } from "./format";

type Form = { id?: string; text: string; all: boolean; churches: (string | null)[]; standing: boolean; until: string };
const EMPTY: Form = { text: "", all: true, churches: [], standing: false, until: "" };

/** The Sunday's items: one-time or standing, for every church or chosen ones; calendar suggestions to take or dismiss. */
export default function NoticeEditor({ sunday, locked }: { sunday: string; locked: boolean }) {
  const notices = useNotices(sunday).data?.data ?? [];
  const suggestions = useSuggestions(sunday).data?.data ?? [];
  const churches = (useChurches().data?.data ?? []).filter((c) => c.status === "active" && c.own_announcements);
  const create = useCreateNotice(sunday);
  const update = useUpdateNotice(sunday);
  const remove = useRemoveNotice(sunday);
  const dismiss = useDismissSuggestion(sunday);
  const [form, setForm] = useState<Form | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!form) return;
    setError(null);
    if (!TAMIL_RE.test(form.text)) { setError(NOT_TAMIL); return; }
    if (!form.all && form.churches.length === 0) { setError("ஆலயத்தைத் தேர்ந்தெடுக்கவும் / Choose at least one church"); return; }
    if (form.standing && form.until && !isSunday(form.until)) { setError("முடிவு நாள் ஞாயிறாக இருக்க வேண்டும் / The last day must be a Sunday"); return; }
    const payload = {
      text_ta: form.text.trim(),
      churches: form.all ? ("all" as const) : form.churches,
      first_sunday: sunday,
      last_sunday: form.standing ? (form.until || null) : sunday,
    };
    const res = form.id ? await update.mutateAsync({ id: form.id, payload: { text_ta: payload.text_ta, churches: payload.churches, last_sunday: payload.last_sunday } }) : await create.mutateAsync(payload);
    if (!res.success) setError(res.message || "சேமிக்க இயலவில்லை / Could not save");
    else setForm(null);
  }

  const move = async (n: SundayNotice, by: number) => {
    const sorted = [...notices];
    const i = sorted.findIndex((x) => x._id === n._id);
    const j = i + by;
    if (j < 0 || j >= sorted.length) return;
    [sorted[i], sorted[j]] = [sorted[j], sorted[i]];
    await Promise.all(sorted.map((x, k) => (x.sort_order === k ? null : update.mutateAsync({ id: x._id, payload: { sort_order: k } }))));
  };

  const churchLabel = (n: SundayNotice) =>
    n.churches === "all" ? "அனைத்து ஆலயங்களும் / All churches" : n.churches.map((id) => churches.find((c) => c.id === id)?.name_ta ?? "?").join(", ");

  return (
    <div className="no-print space-y-4 mb-6">
      {suggestions.length > 0 && !locked && (
        <section className="bg-surface-container-lowest rounded-xl border p-4" style={{ borderColor: "color-mix(in srgb, var(--warning) 45%, transparent)" }}>
          <h3 className="font-bold text-sm mb-2" style={{ color: "var(--on-warning-container)" }}><Bi ta="நாட்காட்டியிலிருந்து பரிந்துரைகள்" en="Suggestions from the calendar" /></h3>
          <ul className="space-y-2">
            {suggestions.map((s) => (
              <li key={s.entry_id} className="flex flex-wrap items-start gap-2 text-sm">
                <span className="flex-1 min-w-[14rem]">{s.text_ta}</span>
                <button type="button" className="text-xs font-bold underline" onClick={() => create.mutate({ text_ta: s.text_ta, first_sunday: sunday, last_sunday: sunday, churches: "all", source_entry_id: s.entry_id, sort_order: notices.length })}>
                  <Bi ta="சேர்" en="Add" />
                </button>
                <button type="button" className="text-xs underline text-on-surface-variant" onClick={() => dismiss.mutate(s.entry_id)}>
                  <Bi ta="வேண்டாம்" en="Dismiss" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="bg-surface-container-lowest rounded-xl border" style={{ borderColor: "var(--outline-variant)" }}>
        <header className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: "var(--outline-variant)" }}>
          <h3 className="font-bold" style={{ color: "var(--primary)" }}><Bi ta="அறிவிப்புகள்" en="Announcements" /></h3>
          {!locked && (
            <button type="button" onClick={() => setForm(EMPTY)} className="px-3 py-1.5 rounded-lg text-xs font-bold" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
              <Bi ta="+ அறிவிப்பு" en="Add item" />
            </button>
          )}
        </header>
        <ol className="divide-y" style={{ borderColor: "var(--outline-variant)" }}>
          {notices.map((n, i) => (
            <li key={n._id} className="px-4 py-3 flex flex-wrap gap-3 items-start">
              <span className="font-bold w-6">{i + 1}.</span>
              <div className="flex-1 min-w-[14rem]">
                <p className="text-sm">{n.text_ta}</p>
                <p className="text-[11px] text-on-surface-variant">
                  {churchLabel(n)} · {n.last_sunday === n.first_sunday ? "ஒருமுறை / One time" : n.last_sunday ? `தொடர் ${formatDate(n.last_sunday)} வரை / Standing until ${formatDate(n.last_sunday)}` : "தொடர் / Standing"}
                </p>
              </div>
              {!locked && (
                <div className="flex gap-2 text-xs font-semibold">
                  <button type="button" onClick={() => move(n, -1)} aria-label="மேலே / Up">↑</button>
                  <button type="button" onClick={() => move(n, 1)} aria-label="கீழே / Down">↓</button>
                  <button type="button" className="underline" onClick={() => setForm({
                    id: n._id, text: n.text_ta, all: n.churches === "all", churches: n.churches === "all" ? [] : n.churches,
                    standing: n.last_sunday !== n.first_sunday, until: n.last_sunday && n.last_sunday !== n.first_sunday ? n.last_sunday : "",
                  })}><Bi ta="திருத்து" en="Edit" /></button>
                  <button type="button" className="underline text-on-error-container" onClick={() => remove.mutate(n._id)}><Bi ta="நீக்கு" en="Remove" /></button>
                </div>
              )}
            </li>
          ))}
          {notices.length === 0 && <li className="px-4 py-3 text-sm text-on-surface-variant">அறிவிப்பு இல்லை / No items yet</li>}
        </ol>
      </section>

      {form && (
        <section className="bg-surface-container-lowest rounded-xl border p-4 space-y-3" style={{ borderColor: "var(--primary)" }}>
          <TamilTextArea value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} rows={4} placeholder="இன்று காலை 9.30 மணிக்கு மறைக்கல்வி நடைபெறும்." />
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-1"><input type="radio" checked={form.all} onChange={() => setForm({ ...form, all: true })} /> அனைத்து ஆலயங்களும் / All churches</label>
            <label className="flex items-center gap-1"><input type="radio" checked={!form.all} onChange={() => setForm({ ...form, all: false })} /> தேர்ந்த ஆலயங்கள் / Chosen churches</label>
          </div>
          {!form.all && (
            <div className="flex flex-wrap gap-3 text-sm">
              {churches.map((c) => (
                <label key={c.id ?? "parish"} className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={form.churches.includes(c.id)}
                    onChange={(e) => setForm({ ...form, churches: e.target.checked ? [...form.churches, c.id] : form.churches.filter((x) => x !== c.id) })}
                  />
                  {c.name_ta}
                </label>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <label className="flex items-center gap-1"><input type="radio" checked={!form.standing} onChange={() => setForm({ ...form, standing: false })} /> ஒருமுறை / One time</label>
            <label className="flex items-center gap-1"><input type="radio" checked={form.standing} onChange={() => setForm({ ...form, standing: true })} /> தொடர் / Standing until</label>
            {form.standing && (
              <span className="flex items-center gap-2">
                <DateInput value={form.until} onValueChange={(v) => setForm({ ...form, until: v })} />
                <span className="text-[11px] text-on-surface-variant">வெறுமை = முடிவில்லை / blank = no end</span>
              </span>
            )}
          </div>
          <FormError message={error} />
          <div className="flex gap-2">
            <button type="button" onClick={save} disabled={create.isPending || update.isPending} className="px-4 py-2 rounded-lg text-sm font-bold" style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>
              <Bi ta="சேமி" en="Save" />
            </button>
            <button type="button" onClick={() => setForm(null)} className="px-4 py-2 rounded-lg text-sm font-bold border" style={{ borderColor: "var(--outline-variant)" }}>
              <Bi ta="ரத்து" en="Cancel" />
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
