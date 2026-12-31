/** Office services (certificates, letters, meetings). Money is integer paise; dates are yyyy-mm-dd. */

export type ServiceKind = 'certificate' | 'letter' | 'meeting';
export type ServiceStatus = 'submitted' | 'in_review' | 'approved' | 'ready' | 'completed' | 'rejected' | 'cancelled';
export type FeeStatus = 'none' | 'due' | 'paid' | 'waived';
/** A gap the registers overview counts; the list can be filtered to it. */
export type RegisterIssue = 'future' | 'no_date' | 'no_name' | 'no_sex' | 'pre_1970';
export const REGISTER_ISSUES: RegisterIssue[] = ['future', 'no_date', 'no_name', 'no_sex', 'pre_1970'];
export type RegisterType = 'baptism' | 'communion' | 'confirmation' | 'marriage' | 'death';
export type CertificateType = 'baptism' | 'first_communion' | 'confirmation' | 'marriage' | 'death';
export type CertificatePurpose = 'marriage' | 'school' | 'job' | 'visa' | 'other';
export type LetterType = 'school_admission' | 'parish_membership' | 'recommendation';
export type CanonicalLetterKind = 'free_status' | 'no_objection';

export interface RequestFileInfo {
  id: string;
  original_name: string;
  mime: string;
  size: number;
  at: string;
  label: string | null;
}

export interface RequestFee {
  amount: number;
  status: FeeStatus;
  method?: 'online' | 'office';
  receipt_number?: string;
  paid_at?: string;
}

/** What the family, and staff who only read, see. No `family_id`; nothing about who acted. */
export interface RequestReaderView {
  id: string;
  kind: ServiceKind;
  details: Record<string, unknown>;
  status: ServiceStatus;
  /** The server's Tamil word for the status. Always show this, never a local translation. */
  status_ta: string;
  public_note_ta: string | null;
  fee?: RequestFee;
  files: RequestFileInfo[];
  /** Each entry carries the server's Tamil word for its own status. */
  timeline: { status: ServiceStatus; status_ta?: string; at: string }[];
  createdAt: string;
  requester_name_ta: string | null;
  requester_phone: string | null;
  raised_via: 'app' | 'office' | 'anbiyam_head' | null;
}

/** Staff with `service_request.manage` get the stored row: `_id`, ids of actors, notes, payment internals. */
export interface RequestStaffView {
  _id: string;
  kind: ServiceKind;
  family_id?: string | null;
  subject_member_id?: string | null;
  raised_by_user_id?: string | null;
  raised_via: 'app' | 'office' | 'anbiyam_head';
  requester_name_ta: string;
  requester_phone: string;
  status: ServiceStatus;
  /** Present when the server adds it; fall back to the reader view's rule of never translating locally. */
  status_ta?: string;
  public_note_ta?: string;
  staff_notes?: { text: string; by?: string; at: string }[];
  details: Record<string, unknown> & {
    certificate_type?: CertificateType;
    purpose?: CertificatePurpose;
    register_entry_id?: string;
    certificate_issue_id?: string;
    subject?: TypedSubject;
  };
  fee: RequestFee & {
    recorded_by?: string;
    waiver?: { by?: string; at?: string; reason_ta?: string };
  };
  payment?: {
    status: string; method?: string; gateway_order_id?: string; amount?: number;
    receipt_number?: string; paid_at?: string; failure_reason?: string;
  };
  refund_due: boolean;
  refund?: { by?: string; at?: string; reference?: string };
  files: RequestFileInfo[];
  assigned_to?: string | null;
  approved_by?: string | null;
  approved_at?: string | null;
  timeline: { status: ServiceStatus; status_ta?: string; at: string; by?: string; note?: string }[];
  createdAt: string;
  updatedAt?: string;
}

export type OfficeRequest = RequestStaffView | RequestReaderView;

/** The reader view carries `id`; the staff row carries `_id`. */
export const isStaffView = (r: OfficeRequest): r is RequestStaffView => '_id' in r;
export const requestIdOf = (r: OfficeRequest) => (isStaffView(r) ? r._id : r.id);

export interface RequestList {
  items: OfficeRequest[];
  total: number;
  page: number;
  page_size: number;
}

export interface TypedSubject {
  name_ta: string;
  name?: string;
  father_name?: string;
  mother_name?: string;
  approx_year?: number;
  place?: string;
}

export interface ServiceFee {
  _id: string;
  kind: ServiceKind;
  sub_kind: string;
  name_ta: string;
  name_en?: string;
  /** Integer paise. */
  amount: number;
  is_active: boolean;
}

// ---- register search -------------------------------------------------------------

export interface RegisterCorrection {
  field: string;
  old_value?: unknown;
  new_value?: unknown;
  reason?: string;
  corrected_at?: string;
}

export interface RegisterEntryRow {
  _id: string;
  register_type: RegisterType;
  authority: 'parish_register' | string;
  register_volume?: string;
  register_page?: string;
  entry_number?: string;
  event_date?: string | null;
  place?: string;
  minister_name?: string;
  member_id?: string | null;
  person_name?: string;
  person_name_ta?: string;
  father_name?: string;
  mother_name?: string;
  groom_name?: string;
  bride_name?: string;
  corrections?: RegisterCorrection[];
  [key: string]: unknown;
}

/** One request to correct a field of a register entry, as `GET /registers/corrections` returns it. */
export type CorrectionStatus = 'pending_assistant' | 'pending_priest' | 'applied' | 'rejected' | 'cancelled' | 'stale';

export interface CorrectionStep {
  /** The deciding account's id; the API does not send a name. */
  by: string;
  role: 'assistant' | 'priest';
  decision: 'approved' | 'rejected';
  note?: string;
  at: string;
}

/** Named apart from {@link RegisterCorrection}, which is a correction already written on an entry. */
export interface RegisterCorrectionRequest {
  _id: string;
  entry_id: string;
  register_type: RegisterType;
  field: string;
  old_value?: string;
  new_value: string;
  reason_en: string;
  reason_ta: string;
  status: CorrectionStatus;
  steps: CorrectionStep[];
  raised_by: string;
  raised_class: 'priest' | 'assistant' | 'staff';
  /** The server's answer to "may this viewer approve or reject it now?" (list and get). Absent from an older API. */
  can_decide?: boolean;
  applied_at?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CorrectionList {
  rows: RegisterCorrectionRequest[];
  total: number;
}

export interface CorrectionCounts {
  waiting_for_me: number;
  raised_by_me_open: number;
}

export interface OpenCorrection {
  id: string;
  field: string;
  status: string;
}

/** `GET /registers/entries/:id`: the entry as a certificate would print it, corrections applied. */
export interface RegisterEntryDetail {
  entry: RegisterEntryRow;
  corrections: RegisterCorrection[];
  warnings?: string[];
  open_corrections?: OpenCorrection[];
}

export interface RegisterSearch {
  rows: RegisterEntryRow[];
  total: number;
  has_more: boolean;
  /** Present on a browse (type with no name). 50 rows per page. */
  page?: number;
}

/** GET /registers/stats. Month arrays have 12 entries, index 0 = January. */
export interface RegisterStats {
  totals: Record<RegisterType, { count: number; first_year: number | null; last_year: number | null }>;
  by_year: {
    year: number;
    baptism: number;
    communion: number;
    confirmation: number;
    marriage: number;
    death: number;
  }[];
  by_month: Record<RegisterType, number[]>;
  year_detail: null | {
    year: number;
    by_month: Record<RegisterType, number[]>;
    totals: Record<RegisterType, number>;
    previous_totals: Record<RegisterType, number>;
  };
  mix: {
    death_age_bands: { label: string; n: number }[];
    baptism_sex: { label: string; n: number }[];
    marriage_banns: { label: string; n: number }[];
    marriage_age_by_decade: { decade: number; groom: number; bride: number }[];
  };
  health: {
    future_dated: number;
    missing_date: number;
    baptism_missing_name: number;
    baptism_missing_sex: number;
    unlinked: Record<RegisterType, number>;
    pre_1970_marriages: number;
  };
}

// ---- printed documents ------------------------------------------------------------

export interface PrintParish {
  name: string;
  name_ta: string | null;
  logo: string | null;
  code: string;
  diocese: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
}

export interface MarginalNote {
  type: string;
  date: string | null;
  place: string | null;
  detail: string | null;
}

/** One "Label : value" line of a certificate form; distances are twips from the left margin. */
export interface FormLine {
  /** The first part of a label the file splits over two paragraphs, printed as its own line above (no colon, no value); space_before_twips goes above it. */
  pre_label?: string;
  label: string;
  value: string;
  value_x_twips?: number;
  /** Where the colon starts ("Label TAB : TAB value"). Absent when the colon is attached to the label, and on a blank-label line. */
  colon_x_twips?: number;
  /** Extra space above the line (the Word file's blank paragraphs / w:before); adds to the space after of the line above. */
  space_before_twips?: number;
  /** No colon column: the file writes "Label :" rather than "Label:". */
  colon_space?: true;
  indent?: { left_twips: number; hanging_twips: number };
}
/** How one heading line is set: weight and size, as the file's runs have it. */
export interface HeadingFormat { bold: boolean; font_pt?: number }
/** The parish's Word form for a certificate, as data (mirrors the backend's certificate-form.ts). */
export interface CertificateForm {
  type: 'baptism' | 'confirmation' | 'marriage' | 'death' | 'communion';
  page: { margin_twips: { top: number; right: number; bottom: number; left: number }; font_pt: number; line_spacing: number; space_after_pt: number };
  heading: string[];
  /** Parallel to heading, same length. */
  heading_format: HeadingFormat[];
  lines: FormLine[];
  /** space_before_twips: parallel to lines; the space above each sign-off paragraph. */
  signoff: { date: string; lines: string[]; space_before_twips: number[] };
  /** The entry was corrected after it was written: "Corrected entry" prints under the sign-off. */
  corrected: boolean;
  /** Lines printed under the sign-off, after "Corrected entry": the marriage validity. */
  footer_notes: string[];
}
/** The "Son of / Wife of" line of a death certificate. */
export type DeathRelation = { kind: 'father' | 'mother' | 'husband' | 'wife'; name: string };
/** `GET /service-requests/:id/death-relation`. */
export interface DeathRelationInfo {
  relation: DeathRelation | null;
  entry_father: string | null;
  entry_mother: string | null;
}
/** `GET /service-requests/:id/certificate/docx`. */
export interface CertificateDocx {
  filename: string;
  base64: string;
}

export interface CertificatePrint {
  parish: PrintParish | null;
  certificate: {
    id: string;
    number: string;
    verify_code: string;
    verify_path: string;
    /** Added by getCertificatePrintAction from PANEL_URL; null when that is unset. */
    verify_url?: string | null;
    type: string;
    purpose: string | null;
    issued_on: string;
    issued_to: string | null;
    with_annotations: boolean;
    revoked: boolean;
    revoked_reason: string | null;
  };
  /** True when the certificate predates snapshots and was rebuilt from the live entry. */
  legacy: boolean;
  subject: { name: string | null; name_ta: string | null; baptismal_name: string | null } | null;
  /** The register entry as it stood when issued, corrections already applied. */
  entry: Record<string, unknown>;
  corrections: RegisterCorrection[];
  warnings?: string[];
  open_corrections?: OpenCorrection[];
  marginal_notes: MarginalNote[];
  /** Only for a marriage-purpose certificate: "valid for six months". */
  marriage_validity: { months: number; from: string; until: string } | null;
  service_request_id: string;
  /** The certificate laid out as the parish's form; null when there is none for this type. */
  form: CertificateForm | null;
}

export interface LetterPrint {
  parish: PrintParish | null;
  letter: {
    id: string;
    number: string;
    verify_code: string;
    verify_path: string;
    /** Added by getLetterPrintAction from PANEL_URL; null when that is unset. */
    verify_url?: string | null;
    type: string;
    issued_on: string;
    revoked: boolean;
    revoked_reason: string | null;
    title_ta: string;
    title_en: string;
    body_ta: string;
    body_en: string;
    notice_ta: string | null;
    notice_en: string | null;
    extra_ta: string | null;
    other_parish_ta?: string | null;
    other_parish_en?: string | null;
    prior_marriage?: { status: string; note_ta: string; note_en: string; date: string | null } | null;
    /** The panel tells the priest the parents could not be printed. */
    parents_missing?: boolean;
  };
  service_request_id: string;
}

export interface IssuedDocument {
  id: string;
  certificate_number: string;
  verify_code: string;
  request: RequestStaffView;
}

export interface VerifyResult {
  valid: boolean;
  kind: string | null;
  number: string | null;
  issued_on: string | null;
  parish_name: string | null;
  parish_name_ta: string | null;
}
