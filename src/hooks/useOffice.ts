'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  approveCorrectionAction,
  cancelCorrectionAction,
  getCorrectionAction,
  getCorrectionCountsAction,
  listCorrectionsAction,
  raiseCorrectionAction,
  rejectCorrectionAction,
  completeMeetingAction,
  createBehalfRequestAction,
  createCounterRequestAction,
  createRegisterEntryAction,
  getCertificatePrintAction,
  getLetterPrintAction,
  getRegisterEntryAction,
  getRegisterStatsAction,
  getServiceRequestAction,
  issueCanonicalLetterAction,
  issueCertificateAction,
  getDeathRelationAction,
  getCertificateDocxAction,
  issueLetterAction,
  linkRegisterEntryAction,
  listServiceFeesAction,
  listServiceRequestsAction,
  markRequestPaidAction,
  refundDoneAction,
  resetPaymentAction,
  revokeCertificateAction,
  searchRegistersAction,
  updateServiceFeeAction,
  updateServiceRequestAction,
  uploadRequestFileAction,
  verifyCertificateAction,
  type BehalfRequestPayload,
  type CounterRequestPayload,
  type CorrectionListQuery,
  type CreateRegisterEntryPayload,
  type RaiseCorrectionPayload,
  type FeeWaiver,
  type IssueCertificatePayload,
  type IssueCanonicalLetterPayload,
  type RegisterSearchQuery,
  type RequestListQuery,
  type UpdateFeePayload,
  type UpdateRequestPayload,
} from '@/actions/office.actions';
import type { ApiResponse } from '@/services/api';

const KEY = 'office-requests';

// ---- requests ------------------------------------------------------------------------------

export function useServiceRequests(q: RequestListQuery, enabled = true) {
  return useQuery({
    queryKey: [KEY, 'list', q],
    queryFn: () => listServiceRequestsAction(q),
    enabled,
    placeholderData: keepPreviousData,
  });
}
export function useServiceRequest(id: string | undefined, enabled = true) {
  return useQuery({
    queryKey: [KEY, 'one', id],
    queryFn: () => getServiceRequestAction(id as string),
    enabled: enabled && Boolean(id),
  });
}

/**
 * Every write on a request changes what the queue and the open request show, and often the
 * fees and printed document too. The server's copy is the truth, so invalidate on success or not:
 * a refused write usually means the request moved on.
 */
function useRequestMutation<V, R>(fn: (v: V) => Promise<ApiResponse<R>>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSettled: () => qc.invalidateQueries({ queryKey: [KEY] }),
  });
}

export function useCreateCounterRequest() {
  return useRequestMutation((p: CounterRequestPayload) => createCounterRequestAction(p));
}
export function useCreateBehalfRequest() {
  return useRequestMutation((p: BehalfRequestPayload) => createBehalfRequestAction(p));
}
export function useUpdateServiceRequest() {
  return useRequestMutation((v: { id: string; payload: UpdateRequestPayload }) => updateServiceRequestAction(v.id, v.payload));
}
export function useMarkRequestPaid() {
  return useRequestMutation((v: { id: string; receipt_number: string }) => markRequestPaidAction(v.id, v.receipt_number));
}
export function useRefundDone() {
  return useRequestMutation((v: { id: string; reference: string }) => refundDoneAction(v.id, v.reference));
}
export function useResetPayment() {
  return useRequestMutation((id: string) => resetPaymentAction(id));
}
export function useCompleteMeeting() {
  return useRequestMutation((v: { id: string; note_ta?: string }) => completeMeetingAction(v.id, v.note_ta));
}
export function useUploadRequestFile() {
  return useRequestMutation((v: { id: string; formData: FormData }) => uploadRequestFileAction(v.id, v.formData));
}
export function useLinkRegisterEntry() {
  return useRequestMutation((v: { id: string; entry_id: string }) => linkRegisterEntryAction(v.id, v.entry_id));
}
export function useIssueCertificate() {
  return useRequestMutation((v: { id: string; waiver?: FeeWaiver; relation?: IssueCertificatePayload["relation"] }) =>
    issueCertificateAction(v.id, { ...v.waiver, ...(v.relation ? { relation: v.relation } : {}) }));
}
export function useDeathRelation(id: string | undefined, enabled = true) {
  return useQuery({
    queryKey: [KEY, 'death-relation', id],
    queryFn: () => getDeathRelationAction(id as string),
    enabled: enabled && Boolean(id),
  });
}
export function useCertificateDocx() {
  return useMutation({ mutationFn: (id: string) => getCertificateDocxAction(id) });
}
export function useRevokeCertificate() {
  return useRequestMutation((v: { certificateId: string; reason_ta: string }) => revokeCertificateAction(v.certificateId, v.reason_ta));
}
export function useIssueLetter() {
  return useRequestMutation((v: { id: string; payload?: FeeWaiver & { extra_ta?: string } }) => issueLetterAction(v.id, v.payload));
}
export function useIssueCanonicalLetter() {
  return useRequestMutation((v: { id: string; payload: IssueCanonicalLetterPayload }) => issueCanonicalLetterAction(v.id, v.payload));
}

// ---- printed documents ------------------------------------------------------------------------

export function useCertificatePrint(id: string | undefined, enabled = true) {
  return useQuery({
    queryKey: [KEY, 'certificate', id],
    queryFn: () => getCertificatePrintAction(id as string),
    enabled: enabled && Boolean(id),
  });
}
export function useLetterPrint(id: string | undefined, enabled = true) {
  return useQuery({
    queryKey: [KEY, 'letter', id],
    queryFn: () => getLetterPrintAction(id as string),
    enabled: enabled && Boolean(id),
  });
}

// ---- fees ---------------------------------------------------------------------------------------

export function useServiceFees(enabled = true) {
  return useQuery({ queryKey: ['office-fees'], queryFn: () => listServiceFeesAction(), enabled });
}
export function useUpdateServiceFee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; payload: UpdateFeePayload }) => updateServiceFeeAction(v.id, v.payload),
    onSuccess: (res) => { if (res.success) qc.invalidateQueries({ queryKey: ['office-fees'] }); },
  });
}

// ---- registers -----------------------------------------------------------------------------------

/**
 * Runs once a name or a member is given, or for a browse: a register type with a year bound and no
 * name. The server refuses anything else. The whole query (browse params and `page` included) is the key.
 */
export function useRegisterSearch(q: RegisterSearchQuery, enabled = true) {
  const browse = Boolean(q.issue || (q.type && (q.from_year || q.to_year)));
  return useQuery({
    queryKey: ['office-register-search', q],
    queryFn: () => searchRegistersAction(q),
    // Any one search field is enough; the API refuses a search with none.
    enabled: enabled && Boolean(q.name?.trim() || q.father?.trim() || q.mother?.trim() || q.year || q.member_id || browse),
    // Paging a browse keeps the previous page on screen until the next one arrives.
    placeholderData: browse ? keepPreviousData : undefined,
  });
}
export function useRegisterStats(q: { from?: string; to?: string; year?: string }, enabled = true) {
  // The key is built from the defined fields only, so `{}` and `{ from: undefined }` share one cache entry.
  const key = { from: q.from || null, to: q.to || null, year: q.year || null };
  return useQuery({
    queryKey: ['registers', 'stats', key],
    queryFn: () => getRegisterStatsAction(q),
    enabled,
    staleTime: 60_000,
    // Keep the last answer on screen while a changed range or year loads, so charts do not flash.
    placeholderData: keepPreviousData,
  });
}
export function useRegisterEntry(id: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ['office-register-entry', id],
    queryFn: () => getRegisterEntryAction(id as string),
    enabled: enabled && Boolean(id),
  });
}
export function useCreateRegisterEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: CreateRegisterEntryPayload) => createRegisterEntryAction(p),
    onSuccess: (res) => { if (res.success) qc.invalidateQueries({ queryKey: ['office-register-search'] }); },
  });
}

// ---- public verification ---------------------------------------------------------------------------

export function useVerifyCertificate() {
  return useMutation({ mutationFn: (code: string) => verifyCertificateAction(code) });
}

// ---- register corrections ----------------------------------------------------------------------

const CORRECTIONS = 'register-corrections';

export function useCorrections(q: CorrectionListQuery, enabled = true) {
  return useQuery({
    queryKey: [CORRECTIONS, 'list', q],
    queryFn: () => listCorrectionsAction(q),
    enabled,
    placeholderData: keepPreviousData,
  });
}
export function useCorrection(id: string | undefined, enabled = true) {
  return useQuery({
    queryKey: [CORRECTIONS, 'one', id],
    queryFn: () => getCorrectionAction(id as string),
    enabled: enabled && Boolean(id),
  });
}
export function useCorrectionCounts(enabled = true) {
  return useQuery({
    queryKey: [CORRECTIONS, 'counts'],
    queryFn: () => getCorrectionCountsAction(),
    enabled,
    refetchInterval: 60_000,
  });
}

/** Lists, counts and the entries themselves change when a request moves; settled, because a refused write usually means it moved already. */
function useCorrectionMutation<V, R>(fn: (v: V) => Promise<ApiResponse<R>>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSettled: () => {
      qc.invalidateQueries({ queryKey: [CORRECTIONS] });
      qc.invalidateQueries({ queryKey: ['office-register-entry'] });
      qc.invalidateQueries({ queryKey: ['office-register-search'] });
    },
  });
}
export function useRaiseCorrection() {
  return useCorrectionMutation((p: RaiseCorrectionPayload) => raiseCorrectionAction(p));
}
export function useApproveCorrection() {
  return useCorrectionMutation((v: { id: string; note?: string }) => approveCorrectionAction(v.id, v.note));
}
export function useRejectCorrection() {
  return useCorrectionMutation((v: { id: string; note: string }) => rejectCorrectionAction(v.id, v.note));
}
export function useCancelCorrection() {
  return useCorrectionMutation((id: string) => cancelCorrectionAction(id));
}
