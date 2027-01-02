"use client";

import { Fragment, Suspense, useEffect, useRef, useState } from "react";
import Bi from "@/components/liturgy/Bi";
import { BField, FormError, TAMIL_RE } from "@/components/liturgy/shared";
import { DateInput, Select, TamilTextInput, TextInput } from "@/components/ui/Field";
import { useCreateRegisterEntry, useRegisterSearch } from "@/hooks/useOffice";
import type { CreateRegisterEntryPayload } from "@/actions/office.actions";
import { formatIfDate } from "@/lib/utils";
import { MONTH_EN, MONTH_TA } from "@/components/registers/months";
import { useOverviewUrl } from "@/components/registers/useOverviewUrl";
import { REGISTER_LABEL } from "./labels";
import EntryCorrections from "./EntryCorrections";
import { useSession } from "@/src/session/SessionProvider";
import { P } from "@/src/session/permissions";
import type { RegisterEntryRow, RegisterIssue, RegisterType } from "@/types/office";

const btn = "px-4 py-2.5 rounded-lg text-sm font-bold disabled:opacity-50";
const amber = { backgroundColor: "var(--primary)", color: "var(--on-primary)" };
const TYPES = Object.keys(REGISTER_LABEL) as RegisterType[];
/** A register entry matches within this many years of the year the family remembers. */
const TOLERANCE = 3;
/** The DTO's array limits. */
const MAX_GODPARENTS = 4;
const MAX_WITNESSES = 6;
/**
 * The browse API needs a year bound. A tile opens a register with no range, which means every entry,
 * so the open side of the range is filled with these. 1800 and 2100 lie outside any parish book.
 */
export const ALL_YEARS = { from: "1800", to: "2100" } as const;
const BROWSE_PAGE_SIZE = 50;
/** Names for the "Worth a look" filters, as shown on the filter chip and the list heading. */
const ISSUE_LABEL: Record<RegisterIssue, { ta: string; en: string }> = {
  future: { ta: "எதிர்காலத் தேதி", en: "dated in the future" },
  no_date: { ta: "தேதி இல்லை", en: "no date" },
  no_name: { ta: "பெயர் இல்லை", en: "no name" },
  no_sex: { ta: "பாலினம் இல்லை", en: "no sex recorded" },
  pre_1970: { ta: "1970-க்கு முந்தையவை", en: "before 1970" },
};
const PLURAL_EN: Record<RegisterType, string> = { baptism: "Baptisms", communion: "First Communions", confirmation: "Confirmations", marriage: "Marriages", death: "Deaths" };
/** Marriage details from the book, groom and bride side by side: [key suffix, Tamil, English, kind]. */
const SPOUSE_FIELDS: [string, string, string, "text" | "age"][] = [
  ["age", "வயது", "age", "age"], ["condition", "நிலை (இளைஞர்/கன்னி…)", "condition (bachelor / spinster…)", "text"],
  ["profession", "தொழில்", "profession", "text"], ["address", "முகவரி", "address", "text"],
  ["father_name", "தந்தை பெயர்", "father's name", "text"], ["caste", "சாதி", "caste", "text"],
];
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

/** The rows of a search or a browse. `onLink` adds the Link button of a certificate request. */
function ResultsTable({ rows, onLink, linkBusy }: { rows: RegisterEntryRow[]; onLink?: (entryId: string) => void; linkBusy?: boolean }) {
  const { can } = useSession();
  const canCorrect = can(P.register.correct);
  const [openId, setOpenId] = useState<string | null>(null);
  return (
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
            <Fragment key={e._id}>
            <tr className="border-t align-top" style={{ borderColor: "var(--outline-variant)" }}>
              <td className="p-2 whitespace-nowrap"><Bi ta={REGISTER_LABEL[e.register_type]?.ta ?? e.register_type} en={REGISTER_LABEL[e.register_type]?.en} /></td>
              <td className="p-2">{nameOf(e) || "—"}</td>
              <td className="p-2">{[e.father_name, e.mother_name].filter(Boolean).join(" / ") || "—"}</td>
              <td className="p-2 whitespace-nowrap">{formatIfDate(e.event_date)}</td>
              <td className="p-2">{e.place ?? "—"}</td>
              <td className="p-2 whitespace-nowrap">
                {[e.register_volume, e.register_page, e.entry_number].map((x) => x ?? "—").join(" · ")}
                {e.authority !== "parish_register" && <div className="text-[11px] text-on-warning-container">{String(e.authority)}</div>}
                {(e.corrections?.length ?? 0) > 0 && <div className="text-[11px] text-on-surface-variant">திருத்தங்கள் / Corrections: {e.corrections?.length}</div>}
                {canCorrect && (
                  <button type="button" aria-expanded={openId === e._id} className="mt-1 text-[11px] font-bold underline" style={{ color: "var(--primary)" }}
                    onClick={() => setOpenId(openId === e._id ? null : e._id)}>
                    <Bi ta="இந்தப் பதிவைத் திருத்து" en="Correct this entry" />
                  </button>
                )}
              </td>
              {onLink && (
                <td className="p-2">
                  <button type="button" disabled={linkBusy} className="px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-50" style={amber} onClick={() => onLink(e._id)}>
                    <Bi ta="இணை" en="Link" />
                  </button>
                </td>
              )}
            </tr>
            {openId === e._id && (
              <tr><td colSpan={onLink ? 7 : 6} className="p-2"><EntryCorrections entryId={e._id} /></td></tr>
            )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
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
  // No field is required on its own: a name is often misspelt in the book, so a parent's name or the
  // year alone is enough. The form needs any one of the four.
  const hasCriterion = Boolean(name.trim() || father.trim() || mother.trim() || yearValid);

  function run(e: React.FormEvent) {
    e.preventDefault();
    if (!hasCriterion || (Boolean(year) && !yearValid)) return;
    setSubmitted({
      type: (fixedType ?? type) || undefined,
      name: name.trim() || undefined,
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
        <BField ta="பெயர்" en="Name"><TextInput value={name} onChange={(e) => setName(e.target.value)} /></BField>
        <BField ta="தந்தை" en="Father"><TextInput value={father} onChange={(e) => setFather(e.target.value)} /></BField>
        <BField ta="தாய்" en="Mother"><TextInput value={mother} onChange={(e) => setMother(e.target.value)} /></BField>
        <BField ta="ஆண்டு" en={`Year (±${TOLERANCE})`} error={year && !yearValid ? "4 இலக்க ஆண்டு / 4-digit year" : null}>
          <TextInput inputMode="numeric" maxLength={4} value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, ""))} />
        </BField>
        <div className="sm:col-span-2 flex flex-wrap gap-2">
          <button type="submit" disabled={!hasCriterion || (Boolean(year) && !yearValid)} className={btn} style={amber}><Bi ta="தேடு" en="Search" /></button>
          {!hasCriterion && (
            <p className="self-center text-xs text-on-surface-variant">
              <Bi ta="ஏதேனும் ஒன்றை நிரப்பினால் போதும்: பெயர், தந்தை, தாய் அல்லது ஆண்டு" en="Fill in any one: name, father, mother or year" />
            </p>
          )}
        </div>
      </form>

      {submitted && q.isLoading && <p className="text-sm text-on-surface-variant">தேடுகிறது… / Searching…</p>}
      {q.data && !q.data.success && <FormError message={q.data.message} />}
      <FormError message={linkError ?? null} />

      {!fixedType && !onLink && (
        <Suspense fallback={null}>
          <BrowseSection showList={submitted === null} onFilterChange={() => setSubmitted(null)} />
        </Suspense>
      )}

      {result && (
        <div className="space-y-2">
          <p className="text-xs text-on-surface-variant">
            {result.total} முடிவுகள் / results{result.has_more ? " · இன்னும் உள்ளன — தேடலைக் குறுக்கவும் / more exist: narrow the search" : ""}
          </p>
          {rows.length === 0 ? (
            <p className="text-sm text-on-surface-variant"><Bi ta="பொருந்தும் பதிவு இல்லை" en="No matching entry" /></p>
          ) : (
            <ResultsTable rows={rows} onLink={onLink} linkBusy={linkBusy} />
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

/** The filter carried by the overview's URL (?type=&from=&to=&month=), as the browse API wants it. */
function useBrowseFilter() {
  const url = useOverviewUrl();
  // A type alone is a browse too: a tile opens a register with no range, which means every entry.
  const active = Boolean(url.type || url.issue);
  return { url, active };
}

function rangeLabel(from?: string, to?: string) {
  if (from && to) return from === to ? from : `${from}–${to}`;
  if (from) return `${from}–`;
  if (to) return `–${to}`;
  return "";
}

/** Filter chips, and below them, unless a name is being searched, the filtered entries newest first. */
function BrowseSection({ showList, onFilterChange }: { showList: boolean; onFilterChange: () => void }) {
  const { url, active } = useBrowseFilter();
  // A changed filter (a tile, a month bar, Clear) drops the name results, so the list or the plain
  // name-search view shows. Not on first mount; a name search with a filter on leaves the key alone.
  const key = `${url.type ?? ""}|${url.from ?? ""}|${url.to ?? ""}|${url.month ?? ""}|${url.issue ?? ""}`;
  const seen = useRef(key);
  useEffect(() => {
    if (seen.current !== key) {
      seen.current = key;
      onFilterChange();
    }
  }, [key, onFilterChange]);
  // Name results ignore type, range and month, so the chips would describe a filter that is not applied.
  if (!active || !showList) return null;
  const monthIdx = url.month && /^\d{1,2}$/.test(url.month) ? Number(url.month) - 1 : -1;
  const month = monthIdx >= 0 && monthIdx < 12 ? monthIdx : -1;
  const clear = () => url.set({ type: undefined, from: undefined, to: undefined, month: undefined, year: undefined, issue: undefined }, { push: true });
  const label = url.type ? REGISTER_LABEL[url.type] : undefined;
  const issue = url.issue ? ISSUE_LABEL[url.issue] : undefined;
  const range = rangeLabel(url.from, url.to);
  const chip = "inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold text-on-surface bg-surface-container";
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2" aria-label="வடிகட்டிகள் / Filters">
        {label && <span className={chip} style={{ borderColor: "var(--outline)" }}><Bi ta={label.ta} en={label.en} /></span>}
        {issue && <span className={chip} style={{ borderColor: "var(--outline)" }}><Bi ta={issue.ta} en={issue.en} /></span>}
        {range && <span className={chip} style={{ borderColor: "var(--outline)" }}>{range}</span>}
        {month >= 0 && <span className={chip} style={{ borderColor: "var(--outline)" }}><Bi ta={MONTH_TA[month]} en={MONTH_EN[month]} /></span>}
        <button
          type="button"
          onClick={clear}
          aria-label="வடிகட்டியை நீக்கு / Clear the filter"
          className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold text-on-surface-variant border border-outline-variant focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span aria-hidden="true">×</span> <Bi ta="நீக்கு" en="Clear" />
        </button>
      </div>
      {showList && (
        <BrowseList
          key={`${url.type ?? ""}|${url.from ?? ""}|${url.to ?? ""}|${url.month ?? ""}|${url.issue ?? ""}`}
          type={url.type}
          issue={url.issue}
          from={url.from}
          to={url.to}
          month={month >= 0 ? String(month + 1) : undefined}
          monthIdx={month}
        />
      )}
    </div>
  );
}

function BrowseList({ type, issue, from, to, month, monthIdx }: { type?: RegisterType; issue?: RegisterIssue; from?: string; to?: string; month?: string; monthIdx: number }) {
  const [page, setPage] = useState(1);
  const q = useRegisterSearch({
    type,
    issue,
    // An issue is its own filter and needs no year bound.
    from_year: issue ? undefined : (from ?? ALL_YEARS.from),
    to_year: issue ? undefined : (to ?? ALL_YEARS.to),
    month,
    page: String(page),
  });
  const result = q.data?.data;
  const total = result?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / BROWSE_PAGE_SIZE));
  const label = type ? REGISTER_LABEL[type] : undefined;
  const range = rangeLabel(from, to);
  const why = issue ? ISSUE_LABEL[issue] : undefined;
  const headTa = [label?.ta, why?.ta, range].filter(Boolean).join(" ") + (monthIdx >= 0 ? `, ${MONTH_TA[monthIdx]}` : "");
  const headEn = [type ? PLURAL_EN[type] : "", why?.en, range].filter(Boolean).join(" ") + (monthIdx >= 0 ? `, ${MONTH_EN[monthIdx]}` : "");
  const nav = "px-3 py-1.5 rounded-lg text-xs font-bold border border-outline-variant text-on-surface disabled:opacity-40";

  if (q.isLoading) return <p className="text-sm text-on-surface-variant" role="status"><Bi ta="ஏற்றுகிறது…" en="Loading…" /></p>;
  if (q.data && !q.data.success) return <FormError message={q.data.message} />;
  if (q.isError || !result) return <FormError message="பதிவுகளை ஏற்ற முடியவில்லை / Could not load the entries" />;
  return (
    <div className={`space-y-2 ${q.isPlaceholderData ? "opacity-70" : ""}`} aria-busy={q.isFetching}>
      <h2 className="text-sm font-bold text-on-surface" data-testid="browse-heading">
        <Bi ta={`${headTa} — ${total.toLocaleString("en-IN")} பதிவுகள்`} en={`${headEn} — ${total.toLocaleString("en-IN")} ${total === 1 ? "entry" : "entries"}`} />
      </h2>
      {result.rows.length === 0 ? (
        <p className="text-sm text-on-surface-variant"><Bi ta="பொருந்தும் பதிவு இல்லை" en="No matching entry" /></p>
      ) : (
        <ResultsTable rows={result.rows} />
      )}
      {total > BROWSE_PAGE_SIZE && (
        <div className="flex items-center justify-between gap-3">
          <button type="button" className={nav} disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><Bi ta="முந்தையது" en="Prev" /></button>
          <span className="text-xs text-on-surface-variant" data-testid="browse-pager">
            <Bi ta={`பக்கம் ${page} / ${pages}`} en={`Page ${page} of ${pages}`} />
          </span>
          <button type="button" className={nav} disabled={page >= pages} onClick={() => setPage((p) => p + 1)}><Bi ta="அடுத்தது" en="Next" /></button>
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
  // Confirmation, communion and death details; text kept as typed, trimmed and omitted when empty on send.
  const [more, setMore] = useState<Record<string, string>>({});
  const setM = (k: string) => (e: { target: { value: string } }) => setMore((m) => ({ ...m, [k]: e.target.value }));
  const m = (k: string) => more[k] ?? "";
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  /**
   * Changing the register drops every type-specific entry. Father and mother are kept: an untouched
   * one already equals the search's value, and one the user typed is theirs, in plain view on every
   * register that shows it.
   */
  function changeType(t: RegisterType) {
    setType(t);
    setDob(""); setGodparents(""); setMore({});
  }

  const marriage = type === "marriage";
  const godparentList = splitNames(godparents);
  const witnessList = splitNames(witnesses);
  const tooMany = type === "baptism" && godparentList.length > MAX_GODPARENTS
    ? `ஞானப்பெற்றோர் ${MAX_GODPARENTS} வரை / At most ${MAX_GODPARENTS} godparents`
    : marriage && witnessList.length > MAX_WITNESSES ? `சாட்சிகள் ${MAX_WITNESSES} வரை / At most ${MAX_WITNESSES} witnesses` : null;
  const bannsDates = [0, 1, 2, 3, 4, 5].map((i) => m(`banns_${i}`)).filter(Boolean);
  const ageBad = (k: string, max: number) => m(k) !== "" && !(/^\d+$/.test(m(k)) && Number(m(k)) <= max);
  const spouseAgeBad = marriage && (["groom_age", "bride_age"] as const).some((k) => ageBad(k, 120));
  // A banns box that holds text but gave no date is half-typed or impossible; DateInput reports "" for both.
  const bannsBad = (i: number) => Boolean(more[`banns_raw_${i}`]) && !m(`banns_${i}`);
  const bannsBadAny = marriage && [0, 1, 2, 3, 4, 5].some(bannsBad);
  const AGE_MSG = (r: string) => `வயது ${r} க்குள் / Age must be ${r}`;
  const ageErr = type === "confirmation" && ageBad("age", 120) ? AGE_MSG("0–120") : type === "death" && ageBad("age_at_death", 130) ? AGE_MSG("0–130") : null;
  const missing = Boolean(tooMany) || Boolean(ageErr) || spouseAgeBad || bannsBadAny ||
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
        sex: opt(m("sex")), address: opt(m("address")), caste: opt(m("caste")), remarks: opt(m("remarks")),
      } : {}),
      ...(type === "communion" ? {
        sponsor_name: opt(sponsor), father_name: opt(father), mother_name: opt(mother), sex: opt(m("sex")),
        date_of_birth: dob || undefined, parent_residence: opt(m("parent_residence")), remarks: opt(m("remarks")),
      } : {}),
      ...(type === "confirmation" ? {
        sponsor_name: opt(sponsor), confirmation_name: opt(confirmationName), father_name: opt(father), mother_name: opt(mother),
        sex: opt(m("sex")), bishop_name: opt(m("bishop_name")), parish_name: opt(m("parish_name")),
        ...(m("age") !== "" ? { age: Number(m("age")) } : {}),
      } : {}),
      ...(marriage ? {
        groom_parish: opt(groomParish), bride_parish: opt(brideParish),
        ...(witnessList.length ? { witnesses: witnessList } : {}),
        banns_note: opt(m("banns_note")), impediment: opt(m("impediment")),
        ...Object.fromEntries((["groom", "bride"] as const).flatMap((side) => SPOUSE_FIELDS.map(([f, , , kind]) => {
          const v = m(`${side}_${f}`).trim();
          return [`${side}_${f}`, v === "" ? undefined : kind === "age" ? Number(v) : v];
        }))),
        ...(bannsDates.length ? { banns_dates: bannsDates } : {}),
      } : {}),
      ...(type === "death" ? {
        date_of_death: dateOfDeath || undefined, burial_date: burialDate || undefined, burial_place: opt(burialPlace),
        father_name: opt(father), mother_name: opt(mother), profession: opt(m("profession")), residence: opt(m("residence")),
        death_place: opt(m("death_place")), cause_note: opt(m("cause_note")),
        ...(m("age_at_death") !== "" ? { age_at_death: Number(m("age_at_death")) } : {}),
        // Unset when the book is silent: only an explicit Yes or No is sent.
        ...Object.fromEntries((["confession_received", "viaticum_received", "anointing_received"] as const)
          .filter((k) => m(k) === "yes" || m(k) === "no").map((k) => [k, m(k) === "yes"])),
      } : {}),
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
          <Select value={type} onChange={(e) => changeType(e.target.value as RegisterType)}>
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
        <BField ta="தந்தை" en="Father"><TextInput maxLength={200} value={father} onChange={(e) => setFather(e.target.value)} /></BField>
        <BField ta="தாய்" en="Mother"><TextInput maxLength={200} value={mother} onChange={(e) => setMother(e.target.value)} /></BField>
        <BField ta="திருமுழுக்குப் பெயர்" en="Baptismal name"><TextInput value={baptismalName} onChange={(e) => setBaptismalName(e.target.value)} /></BField>
        <BField ta="பிறந்த தேதி" en="Date of birth"><DateInput value={dob} onValueChange={setDob} /></BField>
        <BField ta="பிறந்த இடம்" en="Place of birth"><TextInput value={birthPlace} onChange={(e) => setBirthPlace(e.target.value)} /></BField>
        <BField ta="ஞானப்பெற்றோர் (காற்புள்ளியால் பிரிக்கவும்)" en={`Godparents (comma-separated, up to ${MAX_GODPARENTS})`}><TextInput value={godparents} onChange={(e) => setGodparents(e.target.value)} /></BField>
        <BField ta="பாலினம்" en="Sex">
          <Select value={m("sex")} onChange={setM("sex")}>
            <option value="">— / Not recorded</option>
            <option value="Male">ஆண் / Male</option>
            <option value="Female">பெண் / Female</option>
          </Select>
        </BField>
        <BField ta="முகவரி" en="Address"><TextInput maxLength={200} value={m("address")} onChange={setM("address")} /></BField>
        <BField ta="சாதி" en="Caste"><TextInput maxLength={200} value={m("caste")} onChange={setM("caste")} /></BField>
        <BField ta="குறிப்புகள்" en="Remarks"><TextInput maxLength={200} value={m("remarks")} onChange={setM("remarks")} /></BField>
      </>)}
      {(type === "communion" || type === "confirmation" || type === "death") && (<>
        <BField ta="தந்தை" en="Father"><TextInput maxLength={200} value={father} onChange={(e) => setFather(e.target.value)} /></BField>
        <BField ta="தாய்" en="Mother"><TextInput maxLength={200} value={mother} onChange={(e) => setMother(e.target.value)} /></BField>
      </>)}
      {(type === "communion" || type === "confirmation") && (<>
        <BField ta="பாலினம்" en="Sex">
          <Select value={m("sex")} onChange={setM("sex")}>
            <option value="">— / Not recorded</option>
            <option value="Male">ஆண் / Male</option>
            <option value="Female">பெண் / Female</option>
          </Select>
        </BField>
      </>)}
      {type === "communion" && (<>
        <BField ta="பிறந்த தேதி" en="Date of birth"><DateInput value={dob} onValueChange={setDob} /></BField>
        <BField ta="பெற்றோர் வசிப்பிடம்" en="Parents' residence"><TextInput maxLength={200} value={m("parent_residence")} onChange={setM("parent_residence")} /></BField>
        <BField ta="குறிப்புகள்" en="Remarks"><TextInput maxLength={200} value={m("remarks")} onChange={setM("remarks")} /></BField>
      </>)}
      {type === "confirmation" && (<>
        <BField ta="வயது" en="Age" error={ageErr}><TextInput inputMode="numeric" maxLength={3} value={m("age")} onChange={(e) => setMore((x) => ({ ...x, age: e.target.value.replace(/\D/g, "") }))} /></BField>
        <BField ta="ஆயர்" en="Bishop"><TextInput maxLength={200} value={m("bishop_name")} onChange={setM("bishop_name")} /></BField>
        <BField ta="பங்கு" en="Parish"><TextInput maxLength={200} value={m("parish_name")} onChange={setM("parish_name")} /></BField>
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
        <details open={detailsOpen || spouseAgeBad || bannsBadAny} onToggle={(e) => setDetailsOpen(e.currentTarget.open)} className="sm:col-span-2 rounded-lg border p-3" style={{ borderColor: "var(--outline-variant)" }}>
          <summary className="cursor-pointer text-sm font-semibold"><Bi ta="பதிவேட்டிலிருந்து விவரங்கள்" en="Details from the book" /></summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {(["groom", "bride"] as const).map((side) => SPOUSE_FIELDS.map(([f, ta, en, kind]) => {
              const k = `${side}_${f}`;
              const who = side === "groom" ? { ta: "மணமகன்", en: "Groom's" } : { ta: "மணமகள்", en: "Bride's" };
              return (
                <BField key={k} ta={`${who.ta} ${ta}`} en={`${who.en} ${en}`} error={kind === "age" && ageBad(k, 120) ? AGE_MSG("0–120") : null}>
                  {kind === "age"
                    ? <TextInput inputMode="numeric" maxLength={3} value={m(k)} onChange={(e) => setMore((x) => ({ ...x, [k]: e.target.value.replace(/\D/g, "") }))} />
                    : <TextInput maxLength={200} value={m(k)} onChange={setM(k)} />}
                </BField>
              );
            }))}
            <BField ta="அறிவிப்பு குறிப்பு" en="Banns note"><TextInput maxLength={200} value={m("banns_note")} onChange={setM("banns_note")} /></BField>
            <BField ta="தடை" en="Impediment"><TextInput maxLength={200} value={m("impediment")} onChange={setM("impediment")} /></BField>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <BField key={i} ta={`அறிவிப்பு தேதி ${i + 1}`} en={`Banns date ${i + 1}`}
                error={bannsBad(i) ? "முழுமையான சரியான தேதி தேவை / Enter a full, valid date (dd/mm/yyyy) or clear it" : null}>
                <DateInput
                  value={m(`banns_${i}`)}
                  onValueChange={(v: string) => setMore((x) => ({ ...x, [`banns_${i}`]: v }))}
                  onInput={(e) => { const raw = e.currentTarget.value; setMore((x) => ({ ...x, [`banns_raw_${i}`]: raw })); }}
                />
              </BField>
            ))}
          </div>
        </details>
      </>)}
      {type === "death" && (<>
        <BField ta="இறந்த தேதி" en="Date of death (defaults to the event date)"><DateInput value={dateOfDeath} onValueChange={setDateOfDeath} /></BField>
        <BField ta="அடக்க தேதி" en="Date of burial"><DateInput value={burialDate} onValueChange={setBurialDate} /></BField>
        <BField ta="அடக்க இடம்" en="Place of burial"><TextInput value={burialPlace} onChange={(e) => setBurialPlace(e.target.value)} /></BField>
        <BField ta="இறப்புக்கான காரணம்" en="Cause of death"><TextInput maxLength={500} value={m("cause_note")} onChange={setM("cause_note")} /></BField>
        <BField ta="இறந்தபோது வயது" en="Age at death" error={ageErr}><TextInput inputMode="numeric" maxLength={3} value={m("age_at_death")} onChange={(e) => setMore((x) => ({ ...x, age_at_death: e.target.value.replace(/\D/g, "") }))} /></BField>
        <BField ta="தொழில்" en="Profession"><TextInput maxLength={200} value={m("profession")} onChange={setM("profession")} /></BField>
        <BField ta="வசிப்பிடம்" en="Residence"><TextInput maxLength={200} value={m("residence")} onChange={setM("residence")} /></BField>
        <BField ta="இறந்த இடம்" en="Place of death"><TextInput maxLength={200} value={m("death_place")} onChange={setM("death_place")} /></BField>
        {([["confession_received", "பாவசங்கீர்த்தனம்", "Confession"], ["viaticum_received", "நற்கருணை (வியாத்திகம்)", "Viaticum"], ["anointing_received", "நோயில் பூசுதல்", "Anointing of the sick"]] as const).map(([k, ta, en]) => (
          <BField key={k} ta={ta} en={`${en} received`}>
            <Select value={m(k)} onChange={setM(k)}>
              <option value="">பதிவில்லை / Not recorded</option>
              <option value="yes">ஆம் / Yes</option>
              <option value="no">இல்லை / No</option>
            </Select>
          </BField>
        ))}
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
        {(ageErr || spouseAgeBad || bannsBadAny) && (
          <FormError message="மேலே உள்ள பிழைகளைத் திருத்தவும் (வயது அல்லது தேதி) / Fix the errors above (an age or a date) before adding" />
        )}
        {memberId && <p className="text-xs text-on-surface-variant">இந்தப் பதிவு கோரிக்கையின் உறுப்பினருடன் இணைக்கப்படும் / The entry will be tied to the request&apos;s member</p>}
        {done !== null && <p className="text-sm" style={{ color: "var(--on-success-container)" }}>பதிவு சேர்க்கப்பட்டது / Entry added {done}</p>}
        <button type="submit" disabled={missing || create.isPending} className={btn} style={amber}><Bi ta="பதிவைச் சேர்" en="Add entry" /></button>
      </div>
    </form>
  );
}
