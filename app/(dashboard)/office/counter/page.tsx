"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import PageShell from "@/components/ui/PageShell";
import Bi from "@/components/liturgy/Bi";
import { BField, FormError, NOT_TAMIL, TAMIL_RE } from "@/components/liturgy/shared";
import { DateInput, Select, TamilTextInput, TextArea, TextInput } from "@/components/ui/Field";
import NoAccess from "@/components/office/NoAccess";
import AckSlip from "@/components/office/AckSlip";
import { CERT_TYPE, KIND_LABEL, LETTER_TYPE, PURPOSE } from "@/components/office/labels";
import { useCreateCounterRequest } from "@/hooks/useOffice";
import { useFamilies, useFamily } from "@/hooks/useFamilies";
import { getParishNamesAction } from "@/src/actions/parishes.actions";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import type { CounterRequestPayload } from "@/actions/office.actions";
import type { RequestStaffView, ServiceKind } from "@/types/office";

const PHONE = /^[+0-9][0-9 -]{6,18}$/;
const btn = "px-5 py-2.5 rounded-lg text-sm font-bold disabled:opacity-50";

export default function OfficeCounterPage() {
  const { can, user } = useSession();
  const allowed = can(P.service.manage);
  const create = useCreateCounterRequest();
  const { data: parish } = useQuery({
    queryKey: ["parish-name", user?.parish_id],
    queryFn: () => getParishNamesAction(user!.parish_id as string),
    enabled: Boolean(user?.parish_id) && allowed,
  });

  const [search, setSearch] = useState("");
  const [familyId, setFamilyId] = useState("");
  const [familyLabel, setFamilyLabel] = useState("");
  const [kind, setKind] = useState<ServiceKind>("certificate");
  const [requester, setRequester] = useState("");
  const [phone, setPhone] = useState("");
  // certificate
  const [certType, setCertType] = useState("baptism");
  const [purpose, setPurpose] = useState("other");
  const [purposeNote, setPurposeNote] = useState("");
  const [collector, setCollector] = useState("");
  const [memberId, setMemberId] = useState("");
  const [typed, setTyped] = useState(false);
  const [subjTa, setSubjTa] = useState("");
  const [subjEn, setSubjEn] = useState("");
  const [father, setFather] = useState("");
  const [mother, setMother] = useState("");
  const [year, setYear] = useState("");
  const [place, setPlace] = useState("");
  // letter / meeting
  const [letterType, setLetterType] = useState("school_admission");
  const [dates, setDates] = useState<string[]>([""]);
  const [note, setNote] = useState("");
  // receipt
  const [paidHere, setPaidHere] = useState(false);
  const [receipt, setReceipt] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<RequestStaffView | null>(null);

  const { data: found } = useFamilies({ q: search.trim(), limit: "8", status: "active" }, { enabled: allowed && search.trim().length >= 2 && !familyId });
  const { data: famRes } = useFamily(familyId);
  const members = famRes?.data?.members ?? [];
  const title = "கவுண்டர் / Counter";
  if (!allowed) return <NoAccess title={title} />;

  const walkIn = !familyId;
  const useTyped = kind === "certificate" && (walkIn || typed);

  function pickFamily(id: string, label: string, headPhone?: string) {
    setFamilyId(id); setFamilyLabel(label); setSearch(""); setMemberId(""); setTyped(false);
    if (headPhone && !phone) setPhone(headPhone);
  }
  function clearFamily() { setFamilyId(""); setFamilyLabel(""); setMemberId(""); }

  function reset() {
    setDone(null); setError(null); setSearch(""); clearFamily(); setRequester(""); setPhone(""); setPurposeNote(""); setCollector("");
    setTyped(false); setSubjTa(""); setSubjEn(""); setFather(""); setMother(""); setYear(""); setPlace(""); setNote(""); setDates([""]);
    setPaidHere(false); setReceipt("");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!requester.trim() || !TAMIL_RE.test(requester)) return setError(`கோரியவர் பெயர்: ${NOT_TAMIL}`);
    if (!PHONE.test(phone.trim())) return setError("தொலைபேசி எண் சரியில்லை / Enter a valid phone number");
    if (paidHere && !receipt.trim()) return setError("ரசீது எண் தேவை / Receipt number is required");
    // Only a certificate can be a walk-in: a letter speaks for a household member and a meeting
    // is on a family's file, so both need a family; a letter also needs the member it is about.
    if (kind !== "certificate" && !familyId) return setError("இதற்குக் குடும்பம் தேவை — முதலில் குடும்பத்தைத் தேர்ந்தெடுக்கவும் / This needs a family — choose the family first");

    let details: CounterRequestPayload["details"];
    if (kind === "certificate") {
      const base = { certificate_type: certType as never, purpose: purpose as never, ...(purposeNote.trim() ? { purpose_note: purposeNote.trim() } : {}), ...(collector.trim() ? { collector_name: collector.trim() } : {}) };
      if (useTyped) {
        if (!subjTa.trim() || !TAMIL_RE.test(subjTa)) return setError(`நபர் பெயர்: ${NOT_TAMIL}`);
        const y = year.trim() ? Number(year) : undefined;
        if (y !== undefined && (!Number.isInteger(y) || y < 1900 || y > new Date().getFullYear())) return setError("ஆண்டு சரியில்லை / Year looks wrong");
        details = { ...base, subject: { name_ta: subjTa.trim(), ...(subjEn.trim() ? { name: subjEn.trim() } : {}), ...(father.trim() ? { father_name: father.trim() } : {}), ...(mother.trim() ? { mother_name: mother.trim() } : {}), ...(y ? { approx_year: y } : {}), ...(place.trim() ? { place: place.trim() } : {}) } };
      } else {
        if (!memberId) return setError("உறுப்பினரைத் தேர்ந்தெடுக்கவும் / Choose the member");
        details = { ...base, subject_member_id: memberId };
      }
    } else if (kind === "letter") {
      if (letterType === "recommendation" && !note.trim()) return setError("பரிந்துரைக்கு குறிப்பு தேவை / A recommendation needs a note");
      if (!memberId) return setError("உறுப்பினரைத் தேர்ந்தெடுக்கவும் / Choose the member");
      details = { letter_type: letterType as never, subject_member_id: memberId, ...(note.trim() ? { purpose_note: note.trim() } : {}) };
    } else {
      const picked = dates.filter(Boolean);
      details = { topic: "free_status", ...(picked.length ? { preferred_dates: picked } : {}), ...(note.trim() ? { note: note.trim() } : {}) };
    }

    setError(null);
    const res = await create.mutateAsync({
      kind, details, requester_name_ta: requester.trim(), requester_phone: phone.trim(),
      ...(familyId ? { family_id: familyId } : {}),
      ...(paidHere ? { paid_at_office: { receipt_number: receipt.trim() } } : {}),
    });
    if (!res.success || !res.data) return setError(res.message);
    setDone(res.data);
  }

  if (done) {
    return (
      // The slip's print CSS hides every child of the shell except `.slip`, so the slip must be a
      // direct child of PageShell — wrapped in a div, it was hidden with its wrapper and printed blank.
      <PageShell title={title}>
        <p className="no-print mb-4 text-sm font-semibold" style={{ color: "var(--on-success-container)" }}>கோரிக்கை பதிவாயிற்று / Request recorded</p>
        <AckSlip request={done} parishName={parish ? (parish.name_ta || parish.name) : null} />
        <div className="no-print mt-4 flex gap-2">
          <button type="button" onClick={() => window.print()} className={btn} style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}><Bi ta="அச்சிடு" en="Print" /></button>
          <button type="button" onClick={reset} className={`${btn} border bg-surface-container-lowest`} style={{ borderColor: "var(--outline-variant)" }}><Bi ta="புதிய கோரிக்கை" en="New request" /></button>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell title={title} subtitle="அலுவலகத்தில் நேரில் வந்தவருக்கான கோரிக்கை / A request taken in person at the office">
      <form onSubmit={submit} className="bg-surface-container-lowest rounded-xl border p-4 sm:p-6 space-y-5 max-w-3xl" style={{ borderColor: "var(--outline-variant)" }}>
        <section className="space-y-2">
          <div className="text-xs font-bold text-on-surface-variant"><Bi ta="குடும்பம்" en="Family" /></div>
          {familyId ? (
            <div className="flex items-center justify-between rounded-lg px-3 py-2 text-sm" style={{ backgroundColor: "var(--primary-tint)" }}>
              <span className="font-semibold">{familyLabel}</span>
              <button type="button" onClick={clearFamily} className="text-xs underline"><Bi ta="மாற்று" en="Change" /></button>
            </div>
          ) : (
            <>
              <TextInput placeholder="குடும்ப எண் அல்லது பெயர் / Family code or name — or leave empty for a walk-in" value={search} onChange={(e) => setSearch(e.target.value)} />
              {search.trim().length >= 2 && (
                <ul className="rounded-lg border divide-y text-sm" style={{ borderColor: "var(--outline-variant)" }}>
                  {(found?.data?.rows ?? []).map((f) => {
                    const head = typeof f.head_member_id === "object" && f.head_member_id ? (f.head_member_id as { name?: string; name_ta?: string }) : null;
                    const label = `${f.family_code}${head ? ` · ${head.name_ta || head.name}` : ""}`;
                    return <li key={f._id}><button type="button" className="w-full text-left px-3 py-2 hover:bg-surface-container-low" onClick={() => pickFamily(f._id, label, f.primary_phone)}>{label}</button></li>;
                  })}
                  {found && (found.data?.rows ?? []).length === 0 && <li className="px-3 py-2 text-on-surface-variant">கிடைக்கவில்லை / No match</li>}
                </ul>
              )}
              <p className="text-xs text-on-surface-variant">குடும்பம் இல்லாமல் சான்றிதழ் மட்டுமே பதிய முடியும் / Without a family only a certificate can be recorded (a walk-in).</p>
            </>
          )}
        </section>

        <div className="grid gap-4 sm:grid-cols-2">
          <BField ta="கோரியவர் பெயர்" en="Requester name" required lang="tamil"><TamilTextInput value={requester} onChange={(e) => setRequester(e.target.value)} /></BField>
          <BField ta="தொலைபேசி" en="Phone" required><TextInput inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></BField>
        </div>

        <BField ta="கோரிக்கை வகை" en="Kind" required>
          <Select value={kind} onChange={(e) => setKind(e.target.value as ServiceKind)}>
            {(Object.keys(KIND_LABEL) as ServiceKind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k].ta} / {KIND_LABEL[k].en}</option>)}
          </Select>
        </BField>

        {kind === "certificate" && (
          <section className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <BField ta="சான்றிதழ்" en="Certificate" required><Select value={certType} onChange={(e) => setCertType(e.target.value)}>{Object.entries(CERT_TYPE).map(([k, v]) => <option key={k} value={k}>{v.ta} / {v.en}</option>)}</Select></BField>
              <BField ta="நோக்கம்" en="Purpose" required><Select value={purpose} onChange={(e) => setPurpose(e.target.value)}>{Object.entries(PURPOSE).map(([k, v]) => <option key={k} value={k}>{v.ta} / {v.en}</option>)}</Select></BField>
              <BField ta="குறிப்பு" en="Note"><TextInput value={purposeNote} onChange={(e) => setPurposeNote(e.target.value)} /></BField>
              <BField ta="பெறுபவர் பெயர்" en="Collector"><TextInput value={collector} onChange={(e) => setCollector(e.target.value)} /></BField>
            </div>
            {!walkIn && (
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={typed} onChange={(e) => setTyped(e.target.checked)} /><Bi ta="நபர் பதிவில் இல்லை — தட்டச்சு செய்வேன்" en="Person is not in the census — type them in" /></label>
            )}
            {useTyped ? (
              <div className="grid gap-4 sm:grid-cols-2 rounded-lg border p-3" style={{ borderColor: "var(--outline-variant)" }}>
                <BField ta="பெயர் (தமிழ்)" en="Name (Tamil)" required lang="tamil"><TamilTextInput value={subjTa} onChange={(e) => setSubjTa(e.target.value)} /></BField>
                <BField ta="பெயர் (ஆங்கிலம்)" en="Name (English)" lang="english"><TextInput value={subjEn} onChange={(e) => setSubjEn(e.target.value)} /></BField>
                <BField ta="தந்தை" en="Father" lang="english"><TextInput value={father} onChange={(e) => setFather(e.target.value)} /></BField>
                <BField ta="தாய்" en="Mother" lang="english"><TextInput value={mother} onChange={(e) => setMother(e.target.value)} /></BField>
                <BField ta="தோராய ஆண்டு" en="Approximate year"><TextInput inputMode="numeric" maxLength={4} value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, ""))} /></BField>
                <BField ta="இடம்" en="Place" lang="english"><TextInput value={place} onChange={(e) => setPlace(e.target.value)} /></BField>
              </div>
            ) : (
              <BField ta="உறுப்பினர்" en="Member" required>
                <Select value={memberId} onChange={(e) => setMemberId(e.target.value)}>
                  <option value="">—</option>
                  {members.map((m) => <option key={m._id} value={m._id}>{m.name_ta || m.name}</option>)}
                </Select>
              </BField>
            )}
          </section>
        )}

        {kind === "letter" && (
          <section className="space-y-4">
            <BField ta="கடிதம்" en="Letter" required><Select value={letterType} onChange={(e) => setLetterType(e.target.value)}>{Object.entries(LETTER_TYPE).map(([k, v]) => <option key={k} value={k}>{v.ta} / {v.en}</option>)}</Select></BField>
            {walkIn ? (
              <p className="text-xs font-semibold" style={{ color: "var(--on-warning-container)" }}><Bi ta="கடிதத்திற்குக் குடும்பமும் உறுப்பினரும் தேவை" en="A letter needs a family and a member" /></p>
            ) : (
              <BField ta="உறுப்பினர்" en="Member" required><Select value={memberId} onChange={(e) => setMemberId(e.target.value)}><option value="">—</option>{members.map((m) => <option key={m._id} value={m._id}>{m.name_ta || m.name}</option>)}</Select></BField>
            )}
            <BField ta="குறிப்பு" en="Note" required={letterType === "recommendation"}><TextArea rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></BField>
          </section>
        )}

        {kind === "meeting" && (
          <section className="space-y-4">
            <p className="text-sm"><Bi ta="தலைப்பு: திருமண சுதந்திரச் சான்று" en="Topic: free status" /></p>
            {walkIn && <p className="text-xs font-semibold" style={{ color: "var(--on-warning-container)" }}><Bi ta="சந்திப்புக்குக் குடும்பம் தேவை" en="A meeting needs a family" /></p>}
            <div className="space-y-2">
              <div className="text-xs font-bold text-on-surface-variant"><Bi ta="விருப்பத் தேதிகள் (3 வரை)" en="Preferred dates (up to 3)" /></div>
              <div className="flex flex-wrap gap-2">
                {dates.map((d, i) => <div key={i} className="w-40"><DateInput value={d} onValueChange={(v) => setDates(dates.map((x, j) => (j === i ? v : x)))} /></div>)}
                {dates.length < 3 && <button type="button" onClick={() => setDates([...dates, ""])} className="px-3 py-2 rounded-lg border text-xs" style={{ borderColor: "var(--outline-variant)" }}>+ <Bi ta="தேதி" en="Date" className="inline-flex" /></button>}
              </div>
            </div>
            <BField ta="குறிப்பு" en="Note"><TextArea rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></BField>
          </section>
        )}

        <section className="space-y-2 rounded-lg p-3" style={{ backgroundColor: "var(--surface)" }}>
          <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={paidHere} onChange={(e) => setPaidHere(e.target.checked)} /><Bi ta="கட்டணம் அலுவலகத்தில் செலுத்தப்பட்டது" en="Fee paid at the office" /></label>
          {paidHere && <BField ta="ரசீது எண்" en="Receipt number" required><TextInput value={receipt} onChange={(e) => setReceipt(e.target.value)} /></BField>}
        </section>

        <FormError message={error} />
        <div className="flex justify-end">
          <button type="submit" disabled={create.isPending} className={btn} style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}>{create.isPending ? "…" : <Bi ta="பதிவு செய்" en="Record request" />}</button>
        </div>
      </form>
    </PageShell>
  );
}
