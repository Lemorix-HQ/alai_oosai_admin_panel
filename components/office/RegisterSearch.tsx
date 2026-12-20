"use client";

import { useState } from "react";
import Bi from "@/components/liturgy/Bi";
import { BField, FormError, TAMIL_RE } from "@/components/liturgy/shared";
import { DateInput, Select, TamilTextInput, TextInput } from "@/components/ui/Field";
import { useCreateRegisterEntry, useRegisterSearch } from "@/hooks/useOffice";
import type { CreateRegisterEntryPayload } from "@/actions/office.actions";
import { formatIfDate } from "@/lib/utils";
import { REGISTER_LABEL } from "./labels";
import type { RegisterEntryRow, RegisterType } from "@/types/office";

const btn = "px-4 py-2.5 rounded-lg text-sm font-bold disabled:opacity-50";
const amber = { backgroundColor: "var(--primary)", color: "var(--on-primary)" };
const TYPES = Object.keys(REGISTER_LABEL) as RegisterType[];
/** A register entry matches within this many years of the year the family remembers. */
const TOLERANCE = 3;
/** The DTO's array limits. */
const MAX_GODPARENTS = 4;
const MAX_WITNESSES = 6;
const splitNames = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

export interface SearchDefaults {
  name?: string;
  father?: string;
  mother?: string;
  year?: string;
  member_id?: string;
}

function nameOf(e: RegisterEntryRow) {
  if (e.register_type === "marriage") return [e.groom_name, e.bride_name].filter(Boolean).join(" / ");
  return [e.person_name_ta, e.person_name].filter(Boolean).join(" / ");
}

/**
 * Search the parish registers and, when the book has the person but the system does not, backfill the
 * entry from the book. `onLink` makes the Link button appear (a certificate request); without it this is
 * the plain registers search.
 */
export default function RegisterSearch({
  fixedType, defaults, onLink, canCreate, linkBusy, linkError,
}: {
  /** The register a certificate needs. Absent: the user picks. */
  fixedType?: RegisterType;
  defaults?: SearchDefaults;
  onLink?: (entryId: string) => void;
  canCreate: boolean;
  linkBusy?: boolean;
  linkError?: string | null;
}) {
  const [type, setType] = useState<RegisterType | "">(fixedType ?? "");
  const [name, setName] = useState(defaults?.name ?? "");
  const [father, setFather] = useState(defaults?.father ?? "");
  const [mother, setMother] = useState(defaults?.mother ?? "");
  const [year, setYear] = useState(defaults?.year ?? "");
  const [submitted, setSubmitted] = useState<{ type?: RegisterType; name?: string; father?: string; mother?: string; member_id?: string; year?: number; tolerance?: number } | null>(
    defaults?.member_id ? { type: fixedType, member_id: defaults.member_id } : null,
  );
  const [backfill, setBackfill] = useState(false);

  const q = useRegisterSearch(submitted ?? {}, submitted !== null);
  const result = q.data?.data;
  const rows = result?.rows ?? [];
  const yearValid = /^\d{4}$/.test(year);

  function run(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitted({
      type: (fixedType ?? type) || undefined,
      name: name.trim(),
      father: father.trim() || undefined,
      mother: mother.trim() || undefined,
      year: yearValid ? Number(year) : undefined,
      tolerance: yearValid ? TOLERANCE : undefined,
    });
  }

  return (
    <div className="space-y-4">
      <form onSubmit={run} className="grid gap-3 sm:grid-cols-2">
        {!fixedType && (
          <BField ta="பதிவேடு" en="Register">
            <Select value={type} onChange={(e) => setType(e.target.value as RegisterType | "")}>
              <option value="">அனைத்தும் / All</option>
              {TYPES.map((t) => <option key={t} value={t}>{REGISTER_LABEL[t].ta} / {REGISTER_LABEL[t].en}</option>)}
            </Select>
          </BField>
        )}
        <BField ta="பெயர்" en="Name" required><TextInput value={name} onChange={(e) => setName(e.target.value)} /></BField>
        <BField ta="தந்தை" en="Father"><TextInput value={father} onChange={(e) => setFather(e.target.value)} /></BField>
        <BField ta="தாய்" en="Mother"><TextInput value={mother} onChange={(e) => setMother(e.target.value)} /></BField>
        <BField ta="ஆண்டு" en={`Year (±${TOLERANCE})`} error={year && !yearValid ? "4 இலக்க ஆண்டு / 4-digit year" : null}>
          <TextInput inputMode="numeric" maxLength={4} value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, ""))} />
        </BField>
        <div className="sm:col-span-2 flex flex-wrap gap-2">
          <button type="submit" disabled={!name.trim() || (Boolean(year) && !yearValid)} className={btn} style={amber}><Bi ta="தேடு" en="Search" /></button>
        </div>
      </form>

      {submitted && q.isLoading && <p className="text-sm text-on-surface-variant">தேடுகிறது… / Searching…</p>}
      {q.data && !q.data.success && <FormError message={q.data.message} />}
      <FormError message={linkError ?? null} />

      {result && (
        <div className="space-y-2">
          <p className="text-xs text-on-surface-variant">
            {result.total} முடிவுகள் / results{result.has_more ? " · இன்னும் உள்ளன — தேடலைக் குறுக்கவும் / more exist: narrow the search" : ""}
          </p>
          {rows.length === 0 ? (
            <p className="text-sm text-on-surface-variant"><Bi ta="பொருந்தும் பதிவு இல்லை" en="No matching entry" /></p>
          ) : (
            <div className="overflow-x-auto rounded-lg border" style={{ borderColor: "var(--outline-variant)" }}>
              <table className="w-full text-sm">
                <thead className="bg-surface-container-low text-left text-xs text-on-surface-variant">
                  <tr>
                    <th className="p-2">பதிவேடு / Register</th><th className="p-2">பெயர் / Name</th><th className="p-2">பெற்றோர் / Parents</th>
                    <th className="p-2">தேதி / Date</th><th className="p-2">இடம் / Place</th><th className="p-2">தொகுதி-பக்கம்-எண் / Vol-Page-No</th>{onLink && <th className="p-2" />}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((e) => (
                    <tr key={e._id} className="border-t align-top" style={{ borderColor: "var(--outline-variant)" }}>
                      <td className="p-2 whitespace-nowrap"><Bi ta={REGISTER_LABEL[e.register_type]?.ta ?? e.register_type} en={REGISTER_LABEL[e.register_type]?.en} /></td>
                      <td className="p-2">{nameOf(e) || "—"}</td>
                      <td className="p-2">{[e.father_name, e.mother_name].filter(Boolean).join(" / ") || "—"}</td>
                      <td className="p-2 whitespace-nowrap">{formatIfDate(e.event_date)}</td>
                      <td className="p-2">{e.place ?? "—"}</td>
                      <td className="p-2 whitespace-nowrap">
                        {[e.register_volume, e.register_page, e.entry_number].map((x) => x ?? "—").join(" · ")}
                        {e.authority !== "parish_register" && <div className="text-[11px] text-on-warning-container">{String(e.authority)}</div>}
                        {(e.corrections?.length ?? 0) > 0 && <div className="text-[11px] text-on-surface-variant">திருத்தங்கள் / Corrections: {e.corrections?.length}</div>}
                      </td>
                      {onLink && (
                        <td className="p-2">
                          <button type="button" disabled={linkBusy} className="px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-50" style={amber} onClick={() => onLink(e._id)}>
                            <Bi ta="இணை" en="Link" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {canCreate && (
        <div className="rounded-lg border p-3 space-y-3" style={{ borderColor: "var(--outline-variant)" }}>
          <button type="button" className="text-sm font-semibold underline" style={{ color: "var(--primary)" }} onClick={() => setBackfill((v) => !v)}>
            {backfill ? <Bi ta="மூடு" en="Close" /> : <Bi ta="கிடைக்கவில்லை — பதிவேட்டிலிருந்து சேர்க்க" en="Not found — add it from the parish book" />}
          </button>
          {backfill && (
            <BackfillForm
              fixedType={fixedType}
              defaults={{ name, father, mother }}
              memberId={defaults?.member_id}
              onCreated={(row) => { setSubmitted(null); setBackfill(false); onLink?.(row._id); }}
              showCreated={!onLink}
            />
          )}
        </div>
      )}
    </div>
  );
}

/** An entry copied from the parish's own book: volume, page and entry number are what make it certifiable. */
function BackfillForm({
  fixedType, defaults, memberId, onCreated, showCreated,
}: {
  fixedType?: RegisterType;
  defaults: { name: string; father: string; mother: string };
  /** The census member the request is about; the entry is tied to them. */
  memberId?: string;
  onCreated: (row: RegisterEntryRow) => void;
  showCreated: boolean;
}) {
  const create = useCreateRegisterEntry();
  const [type, setType] = useState<RegisterType>(fixedType ?? "baptism");
  const isEn = (s: string) => !TAMIL_RE.test(s);
  const [nameTa, setNameTa] = useState(TAMIL_RE.test(defaults.name) ? defaults.name : "");
  const [nameEn, setNameEn] = useState(isEn(defaults.name) ? defaults.name : "");
  const [father, setFather] = useState(defaults.father);
  const [mother, setMother] = useState(defaults.mother);
  const [groom, setGroom] = useState("");
  const [bride, setBride] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [place, setPlace] = useState("");
  const [minister, setMinister] = useState("");
  const [volume, setVolume] = useState("");
  const [page, setPage] = useState("");
  const [entryNo, setEntryNo] = useState("");
  // Per register: only what the server keeps for that type (TYPE_FIELDS in registers.service).
  const [baptismalName, setBaptismalName] = useState("");
  const [dob, setDob] = useState("");
  const [birthPlace, setBirthPlace] = useState("");
  const [godparents, setGodparents] = useState("");
  const [sponsor, setSponsor] = useState("");
  const [confirmationName, setConfirmationName] = useState("");
  const [groomParish, setGroomParish] = useState("");
  const [brideParish, setBrideParish] = useState("");
  const [witnesses, setWitnesses] = useState("");
  const [dateOfDeath, setDateOfDeath] = useState("");
  const [burialDate, setBurialDate] = useState("");
  const [burialPlace, setBurialPlace] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const marriage = type === "marriage";
  const godparentList = splitNames(godparents);
  const witnessList = splitNames(witnesses);
  const tooMany = type === "baptism" && godparentList.length > MAX_GODPARENTS
    ? `ஞானப்பெற்றோர் ${MAX_GODPARENTS} வரை / At most ${MAX_GODPARENTS} godparents`
    : marriage && witnessList.length > MAX_WITNESSES ? `சாட்சிகள் ${MAX_WITNESSES} வரை / At most ${MAX_WITNESSES} witnesses` : null;
  const missing = Boolean(tooMany) ||
    !eventDate || !volume.trim() || !page.trim() || !entryNo.trim() ||
    (marriage ? !groom.trim() || !bride.trim() : !nameTa.trim() && !nameEn.trim());

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const opt = (s: string) => (s.trim() ? s.trim() : undefined);
    const payload: CreateRegisterEntryPayload = {
      register_type: type,
      register_volume: volume.trim(), register_page: page.trim(), entry_number: entryNo.trim(),
      event_date: eventDate, place: opt(place), minister_name: opt(minister),
      ...(memberId ? { member_id: memberId } : {}),
      ...(marriage
        ? { groom_name: groom.trim(), bride_name: bride.trim() }
        : { person_name: opt(nameEn), person_name_ta: opt(nameTa) }),
      ...(type === "baptism" ? {
        father_name: opt(father), mother_name: opt(mother), baptismal_name: opt(baptismalName),
        date_of_birth: dob || undefined, birth_place: opt(birthPlace),
        ...(godparentList.length ? { godparents: godparentList } : {}),
      } : {}),
      ...(type === "communion" ? { sponsor_name: opt(sponsor) } : {}),
      ...(type === "confirmation" ? { sponsor_name: opt(sponsor), confirmation_name: opt(confirmationName) } : {}),
      ...(marriage ? {
        groom_parish: opt(groomParish), bride_parish: opt(brideParish),
        ...(witnessList.length ? { witnesses: witnessList } : {}),
      } : {}),
      ...(type === "death" ? { date_of_death: dateOfDeath || undefined, burial_date: burialDate || undefined, burial_place: opt(burialPlace) } : {}),
    };
    const res = await create.mutateAsync(payload);
    if (!res.success) return setError(res.message);
    if (showCreated) setDone(res.data ? `${res.data.register_volume ?? ""}-${res.data.register_page ?? ""}-${res.data.entry_number ?? ""}` : "");
    onCreated(res.data as RegisterEntryRow);
  }

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      {!fixedType && (
        <BField ta="பதிவேடு" en="Register" required>
          <Select value={type} onChange={(e) => setType(e.target.value as RegisterType)}>
            {TYPES.map((t) => <option key={t} value={t}>{REGISTER_LABEL[t].ta} / {REGISTER_LABEL[t].en}</option>)}
          </Select>
        </BField>
      )}
      {marriage ? (<>
        <BField ta="மணமகன்" en="Groom" required><TextInput value={groom} onChange={(e) => setGroom(e.target.value)} /></BField>
        <BField ta="மணமகள்" en="Bride" required><TextInput value={bride} onChange={(e) => setBride(e.target.value)} /></BField>
      </>) : (<>
        <BField ta="பெயர் (தமிழ்)" en="Name (Tamil)" lang="tamil"><TamilTextInput value={nameTa} onChange={(e) => setNameTa(e.target.value)} /></BField>
        <BField ta="பெயர் (ஆங்கிலம்)" en="Name (English)" lang="english"><TextInput value={nameEn} onChange={(e) => setNameEn(e.target.value)} /></BField>
      </>)}
      {type === "baptism" && (<>
        <BField ta="தந்தை" en="Father"><TextInput value={father} onChange={(e) => setFather(e.target.value)} /></BField>
        <BField ta="தாய்" en="Mother"><TextInput value={mother} onChange={(e) => setMother(e.target.value)} /></BField>
        <BField ta="திருமுழுக்குப் பெயர்" en="Baptismal name"><TextInput value={baptismalName} onChange={(e) => setBaptismalName(e.target.value)} /></BField>
        <BField ta="பிறந்த தேதி" en="Date of birth"><DateInput value={dob} onValueChange={setDob} /></BField>
        <BField ta="பிறந்த இடம்" en="Place of birth"><TextInput value={birthPlace} onChange={(e) => setBirthPlace(e.target.value)} /></BField>
        <BField ta="ஞானப்பெற்றோர் (காற்புள்ளியால் பிரிக்கவும்)" en={`Godparents (comma-separated, up to ${MAX_GODPARENTS})`}><TextInput value={godparents} onChange={(e) => setGodparents(e.target.value)} /></BField>
      </>)}
      {(type === "communion" || type === "confirmation") && (
        <BField ta="ஞானப்பெற்றோர் / சாட்சி" en="Sponsor"><TextInput value={sponsor} onChange={(e) => setSponsor(e.target.value)} /></BField>
      )}
      {type === "confirmation" && (
        <BField ta="உறுதிப்பூசுதல் பெயர்" en="Confirmation name"><TextInput value={confirmationName} onChange={(e) => setConfirmationName(e.target.value)} /></BField>
      )}
      {marriage && (<>
        <BField ta="மணமகன் பங்கு" en="Groom's parish"><TextInput value={groomParish} onChange={(e) => setGroomParish(e.target.value)} /></BField>
        <BField ta="மணமகள் பங்கு" en="Bride's parish"><TextInput value={brideParish} onChange={(e) => setBrideParish(e.target.value)} /></BField>
        <BField ta="சாட்சிகள் (காற்புள்ளியால் பிரிக்கவும்)" en={`Witnesses (comma-separated, up to ${MAX_WITNESSES})`}><TextInput value={witnesses} onChange={(e) => setWitnesses(e.target.value)} /></BField>
      </>)}
      {type === "death" && (<>
        <BField ta="இறந்த தேதி" en="Date of death (defaults to the event date)"><DateInput value={dateOfDeath} onValueChange={setDateOfDeath} /></BField>
        <BField ta="அடக்க தேதி" en="Date of burial"><DateInput value={burialDate} onValueChange={setBurialDate} /></BField>
        <BField ta="அடக்க இடம்" en="Place of burial"><TextInput value={burialPlace} onChange={(e) => setBurialPlace(e.target.value)} /></BField>
      </>)}
      <BField ta="நிகழ்வு தேதி" en="Event date" required><DateInput value={eventDate} onValueChange={setEventDate} /></BField>
      <BField ta="இடம்" en="Place"><TextInput value={place} onChange={(e) => setPlace(e.target.value)} /></BField>
      <BField ta="அருட்பணியாளர்" en="Minister"><TextInput value={minister} onChange={(e) => setMinister(e.target.value)} /></BField>
      <div className="grid grid-cols-3 gap-2 sm:col-span-2">
        <BField ta="தொகுதி" en="Volume" required><TextInput value={volume} onChange={(e) => setVolume(e.target.value)} /></BField>
        <BField ta="பக்கம்" en="Page" required><TextInput value={page} onChange={(e) => setPage(e.target.value)} /></BField>
        <BField ta="பதிவு எண்" en="Entry no." required><TextInput value={entryNo} onChange={(e) => setEntryNo(e.target.value)} /></BField>
      </div>
      <div className="sm:col-span-2 space-y-2">
        <FormError message={error ?? tooMany} />
        {memberId && <p className="text-xs text-on-surface-variant">இந்தப் பதிவு கோரிக்கையின் உறுப்பினருடன் இணைக்கப்படும் / The entry will be tied to the request&apos;s member</p>}
        {done !== null && <p className="text-sm" style={{ color: "var(--on-success-container)" }}>பதிவு சேர்க்கப்பட்டது / Entry added {done}</p>}
        <button type="submit" disabled={missing || create.isPending} className={btn} style={amber}><Bi ta="பதிவைச் சேர்" en="Add entry" /></button>
      </div>
    </form>
  );
}
