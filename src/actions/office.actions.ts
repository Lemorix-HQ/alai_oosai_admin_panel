'use server';

import { getRequest, patchRequest, postRequest } from '@/services/api';
import type {
  CanonicalLetterKind,
  CertificateDocx,
  CertificatePrint,
  CertificatePurpose,
  CertificateType,
  CorrectionCounts,
  CorrectionList,
  DeathRelation,
  DeathRelationInfo,
  IssuedDocument,
  LetterPrint,
  LetterType,
  OfficeRequest,
  RegisterCorrectionRequest,
  RegisterEntryDetail,
  RegisterEntryRow,
  RegisterSearch,
  RegisterStats,
  RegisterIssue,
  RegisterType,
  RequestFileInfo,
  RequestList,
  RequestStaffView,
  ServiceFee,
  ServiceKind,
  TypedSubject,
  VerifyResult,
} from '@/types/office';

/** Drops undefined/empty values: the GET helper turns params into a query string as-is. */
function clean<Q extends object>(q: Q): Record<string, string> {
  return Object.fromEntries(
    Object.entries(q).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, String(v)]),
  );
}

// ---- payloads ------------------------------------------------------------------------

export interface RequestListQuery {
  kind?: ServiceKind;
  status?: string;
  /** yyyy-mm-dd */
  from?: string;
  to?: string;
  page?: number;
  /** Lists the requests the office owes money back on. */
  refund_due?: boolean;
}

export interface CertificateRequestDetails {
  subject_member_id?: string;
  subject?: TypedSubject;
  certificate_type: CertificateType;
  purpose: CertificatePurpose;
  purpose_note?: string;
  collector_name?: string;
}
export interface LetterRequestDetails {
  subject_member_id?: string;
  letter_type: LetterType;
  purpose_note?: string;
}
export interface MeetingRequestDetails {
  topic: 'free_status';
  preferred_dates?: string[];
  note?: string;
}

export interface BehalfRequestPayload {
  kind: ServiceKind;
  details: CertificateRequestDetails | LetterRequestDetails | MeetingRequestDetails;
  family_id?: string;
  requester_name_ta: string;
  requester_phone: string;
}
/** Counter mode: the same, plus cash already taken at the desk. */
export interface CounterRequestPayload extends BehalfRequestPayload {
  paid_at_office?: { receipt_number: string };
}

export interface UpdateRequestPayload {
  status?: string;
  public_note_ta?: string;
  staff_note?: string;
  assigned_to?: string;
}

/** Issuing with the fee still due needs an explicit waiver and a Tamil reason. */
export interface FeeWaiver {
  waive_fee?: boolean;
  waive_reason_ta?: string;
}

export interface IssueCanonicalLetterPayload extends FeeWaiver {
  kind: CanonicalLetterKind;
  member_id: string;
  other_parish_ta: string;
  other_parish_en?: string;
  extra_ta?: string;
}

export interface UpdateFeePayload {
  /** Integer paise. */
  amount?: number;
  name_ta?: string;
  name_en?: string;
  is_active?: boolean;
}

export interface RegisterSearchQuery {
  type?: RegisterType;
  name?: string;
  father?: string;
  mother?: string;
  member_id?: string;
  year?: number;
  tolerance?: number;
  /** Browse params: with `type` and no name. */
  from_year?: string;
  to_year?: string;
  month?: string;
  /** Browse the entries behind one overview count; needs no name or year. */
  issue?: RegisterIssue;
  page?: string;
}

/** Backfill: copied from the parish's own book, so volume, page and entry number are required. */
export interface CreateRegisterEntryPayload {
  register_type: RegisterType;
  register_volume: string;
  register_page: string;
  entry_number: string;
  event_date: string;
  place?: string;
  minister_name?: string;
  member_id?: string;
  person_name?: string;
  person_name_ta?: string;
  baptismal_name?: string;
  date_of_birth?: string;
  birth_place?: string;
  father_name?: string;
  mother_name?: string;
  godparents?: string[];
  is_convert?: boolean;
  sponsor_name?: string;
  confirmation_name?: string;
  batch_year?: string;
  groom_name?: string;
  bride_name?: string;
  groom_member_id?: string;
  bride_member_id?: string;
  groom_parish?: string;
  bride_parish?: string;
  witnesses?: string[];
  date_of_death?: string;
  burial_date?: string;
  burial_place?: string;
  // confirmation
  age?: number;
  sex?: string;
  bishop_name?: string;
  parish_name?: string;
  // communion
  parent_residence?: string;
  remarks?: string;
  // baptism
  address?: string;
  caste?: string;
  // marriage
  banns_dates?: string[];
  groom_age?: number;
  bride_age?: number;
  groom_condition?: string;
  bride_condition?: string;
  groom_profession?: string;
  bride_profession?: string;
  groom_address?: string;
  bride_address?: string;
  groom_father_name?: string;
  bride_father_name?: string;
  groom_caste?: string;
  bride_caste?: string;
  banns_note?: string;
  impediment?: string;
  // death
  age_at_death?: number;
  profession?: string;
  residence?: string;
  death_place?: string;
  confession_received?: boolean;
  viaticum_received?: boolean;
  anointing_received?: boolean;
  [key: string]: unknown;
}

// ---- requests --------------------------------------------------------------------------

export async function listServiceRequestsAction(q: RequestListQuery = {}) {
  return getRequest<Record<string, string>, RequestList>('/service-requests', clean(q));
}
export async function getServiceRequestAction(id: string) {
  return getRequest<undefined, OfficeRequest>(`/service-requests/${id}`);
}
/** Counter mode (`service_request.manage`). */
export async function createCounterRequestAction(payload: CounterRequestPayload) {
  return postRequest<CounterRequestPayload, RequestStaffView>('/service-requests', payload);
}
/** An Anbiyam head raising for a family (`service_request.raise.behalf`). */
export async function createBehalfRequestAction(payload: BehalfRequestPayload) {
  return postRequest<BehalfRequestPayload, OfficeRequest>('/service-requests/behalf', payload);
}
export async function updateServiceRequestAction(id: string, payload: UpdateRequestPayload) {
  return patchRequest<UpdateRequestPayload, RequestStaffView>(`/service-requests/${id}`, payload);
}
export async function markRequestPaidAction(id: string, receipt_number: string) {
  return postRequest<{ receipt_number: string }, RequestStaffView>(`/service-requests/${id}/mark-paid`, { receipt_number });
}
export async function refundDoneAction(id: string, reference: string) {
  return postRequest<{ reference: string }, RequestStaffView>(`/service-requests/${id}/refund-done`, { reference });
}
export async function resetPaymentAction(id: string) {
  return postRequest<undefined, unknown>(`/service-requests/${id}/reset-payment`);
}
/** Completes a meeting request (`letter.canonical.issue`). */
export async function completeMeetingAction(id: string, note_ta?: string) {
  return postRequest<{ note_ta?: string }, RequestStaffView>(`/service-requests/${id}/complete-meeting`, note_ta ? { note_ta } : {});
}

/** Staff upload (`service_request.manage`). A File must be rebuilt as a Blob to cross the action boundary. */
export async function uploadRequestFileAction(id: string, formData: FormData) {
  const out = new FormData();
  for (const [key, value] of formData.entries()) {
    if (value instanceof File) {
      out.append(key, new Blob([await value.arrayBuffer()], { type: value.type }), value.name);
    } else {
      out.append(key, value);
    }
  }
  return postRequest<FormData, RequestFileInfo>(`/service-requests/${id}/files`, out);
}

// ---- fees ------------------------------------------------------------------------------

export async function listServiceFeesAction() {
  return getRequest<undefined, ServiceFee[]>('/service-fees');
}
export async function updateServiceFeeAction(id: string, payload: UpdateFeePayload) {
  return patchRequest<UpdateFeePayload, ServiceFee>(`/service-fees/${id}`, payload);
}

/**
 * The address a printed certificate or letter sends its reader to, e.g.
 * https://admin.alaiosai.in/verify/AB12CD. PANEL_URL is read here, at runtime, so the same image
 * serves every stack. Unset: null, and the sheet falls back to the printing browser's own address.
 */
function verifyUrl(path: string): string | null {
  const base = (process.env.PANEL_URL ?? '').trim().replace(/\/+$/, '');
  return base ? `${base}${path}` : null;
}

// ---- certificates ------------------------------------------------------------------------

export async function linkRegisterEntryAction(id: string, entry_id: string) {
  return postRequest<{ entry_id: string }, RequestStaffView>(`/service-requests/${id}/link-entry`, { entry_id });
}
/** A death certificate also takes the relationship line; leave `relation` out for none. */
export type IssueCertificatePayload = FeeWaiver & { relation?: DeathRelation };
export async function issueCertificateAction(id: string, payload: IssueCertificatePayload = {}) {
  return postRequest<IssueCertificatePayload, IssuedDocument>(`/service-requests/${id}/issue-certificate`, payload);
}
export async function getDeathRelationAction(id: string) {
  return getRequest<undefined, DeathRelationInfo>(`/service-requests/${id}/death-relation`);
}
export async function getCertificateDocxAction(id: string) {
  return getRequest<undefined, CertificateDocx>(`/service-requests/${id}/certificate/docx`);
}
export async function getCertificatePrintAction(id: string) {
  const res = await getRequest<undefined, CertificatePrint>(`/service-requests/${id}/certificate`);
  if (res.data) res.data.certificate.verify_url = verifyUrl(res.data.certificate.verify_path);
  return res;
}
export async function revokeCertificateAction(certificateId: string, reason_ta: string) {
  return postRequest<{ reason_ta: string }, { id: string; certificate_number: string; revoked_at: string }>(
    `/certificates/${certificateId}/revoke`,
    { reason_ta },
  );
}

// ---- letters -----------------------------------------------------------------------------

export async function issueLetterAction(id: string, payload: FeeWaiver & { extra_ta?: string } = {}) {
  return postRequest<FeeWaiver & { extra_ta?: string }, IssuedDocument>(`/service-requests/${id}/issue-letter`, payload);
}
export async function issueCanonicalLetterAction(id: string, payload: IssueCanonicalLetterPayload) {
  return postRequest<IssueCanonicalLetterPayload, IssuedDocument>(`/service-requests/${id}/issue-canonical-letter`, payload);
}
export async function getLetterPrintAction(id: string) {
  const res = await getRequest<undefined, LetterPrint>(`/service-requests/${id}/letter`);
  if (res.data) res.data.letter.verify_url = verifyUrl(res.data.letter.verify_path);
  return res;
}

// ---- registers ----------------------------------------------------------------------------

export interface RegisterStatsQuery {
  from?: string;
  to?: string;
  year?: string;
}

export async function getRegisterStatsAction(q: RegisterStatsQuery) {
  return getRequest<Record<string, string>, RegisterStats>('/registers/stats', clean(q));
}

export async function searchRegistersAction(q: RegisterSearchQuery) {
  return getRequest<Record<string, string>, RegisterSearch>('/registers/search', clean(q));
}
/** One entry by id (`register.read`), with its corrections applied. */
export async function getRegisterEntryAction(id: string) {
  return getRequest<undefined, RegisterEntryDetail>(`/registers/entries/${encodeURIComponent(id)}`);
}
export async function createRegisterEntryAction(payload: CreateRegisterEntryPayload) {
  return postRequest<CreateRegisterEntryPayload, RegisterEntryRow>('/registers/entries', payload);
}

// ---- public verification -------------------------------------------------------------------

/**
 * The public route needs no session; it is called with auth 'none'. The API throttles it per client
 * IP, so the visitor's address is forwarded — otherwise every check arrives from the panel's server.
 */
export async function verifyCertificateAction(code: string) {
  return getRequest<undefined, VerifyResult>(
    `/public/certificates/verify/${encodeURIComponent(code.trim())}`, undefined, undefined, 'none', { forwardClientIp: true },
  );
}

// ---- register corrections -----------------------------------------------------------------

export interface CorrectionListQuery {
  status?: string;
  mine?: boolean;
  /** Server-side "waiting for me": same predicate as the counts; overrides `status`. */
  waiting_for_me?: boolean;
  page?: number;
  limit?: number;
}
export interface RaiseCorrectionPayload {
  entry_id: string;
  field: string;
  new_value: string | number;
  reason_en: string;
  reason_ta: string;
}

export async function listCorrectionsAction(q: CorrectionListQuery) {
  return getRequest<Record<string, string>, CorrectionList>('/registers/corrections', clean(q));
}
export async function getCorrectionAction(id: string) {
  return getRequest<undefined, RegisterCorrectionRequest>(`/registers/corrections/${encodeURIComponent(id)}`);
}
export async function getCorrectionCountsAction() {
  return getRequest<undefined, CorrectionCounts>('/registers/corrections/counts');
}
export async function raiseCorrectionAction(payload: RaiseCorrectionPayload) {
  return postRequest<RaiseCorrectionPayload, RegisterCorrectionRequest>('/registers/corrections', payload);
}
export async function approveCorrectionAction(id: string, note?: string) {
  return postRequest<{ note?: string }, RegisterCorrectionRequest>(
    `/registers/corrections/${encodeURIComponent(id)}/approve`,
    note?.trim() ? { note: note.trim() } : {},
  );
}
export async function rejectCorrectionAction(id: string, note: string) {
  return postRequest<{ note: string }, RegisterCorrectionRequest>(
    `/registers/corrections/${encodeURIComponent(id)}/reject`,
    { note: note.trim() },
  );
}
export async function cancelCorrectionAction(id: string) {
  return postRequest<undefined, RegisterCorrectionRequest>(`/registers/corrections/${encodeURIComponent(id)}/cancel`);
}
