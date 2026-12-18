'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  cancelForMassAction,
  clearRefundAction,
  createIntentionReasonAction,
  createMassRuleAction,
  listMassRulesAction,
  previewMassRuleAction,
  retireMassRuleAction,
  updateMassRuleAction,
  createIntentionTemplateAction,
  createMassSlotAction,
  createOfficeIntentionAction,
  createSlotExceptionAction,
  getIntentionCalendarAction,
  getIntentionReportAction,
  getReadingSheetAction,
  listIntentionReasonsAction,
  listIntentionsAction,
  listIntentionTemplatesAction,
  listMassSlotsAction,
  listSlotExceptionsAction,
  markIntentionsOfferedAction,
  updateIntentionAction,
  updateIntentionReasonAction,
  updateIntentionTemplateAction,
  updateMassSlotAction,
  updateSlotExceptionAction,
  type CancelForMassPayload,
  type IntentionListQuery,
  type MassRulePayload,
  type IntentionReasonPayload,
  type IntentionTemplatePayload,
  type MarkOfferedPayload,
  type MassSlotExceptionPayload,
  type MassSlotExceptionUpdate,
  type MassSlotPayload,
  type OfficeBookingPayload,
  type ReadingSheetQuery,
  type UpdateBookingPayload,
} from '@/actions/liturgy.actions';

type QC = ReturnType<typeof useQueryClient>;

// Timetable changes alter the calendar and what can be booked; bookings alter
// the calendar counts, the list, the reading sheet and the report.
const invalidateConfig = (qc: QC, key: string) => {
  qc.invalidateQueries({ queryKey: ['liturgy', key] });
  qc.invalidateQueries({ queryKey: ['liturgy', 'calendar'] });
  qc.invalidateQueries({ queryKey: ['liturgy', 'reading-sheet'] });
};
const invalidateBookings = (qc: QC) => {
  for (const k of ['calendar', 'list', 'reading-sheet', 'report']) {
    qc.invalidateQueries({ queryKey: ['liturgy', k] });
  }
};

// ------------------------------------------------------------------ config reads

export function useMassSlots() {
  return useQuery({ queryKey: ['liturgy', 'slots'], queryFn: () => listMassSlotsAction() });
}
export function useSlotExceptions() {
  return useQuery({ queryKey: ['liturgy', 'exceptions'], queryFn: () => listSlotExceptionsAction() });
}
export function useIntentionReasons() {
  return useQuery({ queryKey: ['liturgy', 'reasons'], queryFn: () => listIntentionReasonsAction() });
}
export function useIntentionTemplates() {
  return useQuery({ queryKey: ['liturgy', 'templates'], queryFn: () => listIntentionTemplatesAction() });
}

export function useMassRules() {
  return useQuery({ queryKey: ['liturgy', 'rules'], queryFn: () => listMassRulesAction() });
}

// --------------------------------------------------------------- config mutations

export function useCreateMassSlot() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: MassSlotPayload) => createMassSlotAction(p),
    onSuccess: (res) => { if (res.success) invalidateConfig(qc, 'slots'); },
  });
}
export function useUpdateMassSlot() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; payload: Partial<MassSlotPayload> }) => updateMassSlotAction(v.id, v.payload),
    onSuccess: (res) => { if (res.success) invalidateConfig(qc, 'slots'); },
  });
}

export function useCreateSlotException() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: MassSlotExceptionPayload) => createSlotExceptionAction(p),
    onSuccess: (res) => { if (res.success) invalidateConfig(qc, 'exceptions'); },
  });
}
export function useUpdateSlotException() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; payload: MassSlotExceptionUpdate }) => updateSlotExceptionAction(v.id, v.payload),
    onSuccess: (res) => { if (res.success) invalidateConfig(qc, 'exceptions'); },
  });
}

export function useCreateIntentionReason() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: IntentionReasonPayload) => createIntentionReasonAction(p),
    onSuccess: (res) => { if (res.success) invalidateConfig(qc, 'reasons'); },
  });
}
export function useUpdateIntentionReason() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; payload: Partial<IntentionReasonPayload> }) =>
      updateIntentionReasonAction(v.id, v.payload),
    onSuccess: (res) => { if (res.success) invalidateConfig(qc, 'reasons'); },
  });
}

export function useCreateIntentionTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: IntentionTemplatePayload) => createIntentionTemplateAction(p),
    onSuccess: (res) => { if (res.success) invalidateConfig(qc, 'templates'); },
  });
}
export function useUpdateIntentionTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; payload: Partial<IntentionTemplatePayload> }) =>
      updateIntentionTemplateAction(v.id, v.payload),
    onSuccess: (res) => { if (res.success) invalidateConfig(qc, 'templates'); },
  });
}

// A rule changes what the calendar shows and what can be booked.
export function useCreateMassRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: MassRulePayload) => createMassRuleAction(p),
    onSuccess: (res) => { if (res.success) { invalidateConfig(qc, 'rules'); invalidateBookings(qc); } },
  });
}
export function useUpdateMassRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; payload: Partial<MassRulePayload> }) => updateMassRuleAction(v.id, v.payload),
    onSuccess: (res) => { if (res.success) { invalidateConfig(qc, 'rules'); invalidateBookings(qc); } },
  });
}
export function useRetireMassRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; confirm?: boolean }) => retireMassRuleAction(v.id, v.confirm),
    onSuccess: (res) => { if (res.success) { invalidateConfig(qc, 'rules'); invalidateBookings(qc); } },
  });
}
export function usePreviewMassRule() {
  return useMutation({ mutationFn: (p: MassRulePayload) => previewMassRuleAction(p) });
}
export function useCancelForMass() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: CancelForMassPayload) => cancelForMassAction(p),
    onSuccess: (res) => { if (res.success) invalidateBookings(qc); },
  });
}
export function useClearRefund() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => clearRefundAction(id),
    onSuccess: (res) => { if (res.success) invalidateBookings(qc); },
  });
}

// ---------------------------------------------------------------------- bookings

export function useIntentionCalendar(from: string | undefined, to: string | undefined) {
  return useQuery({
    queryKey: ['liturgy', 'calendar', from, to],
    queryFn: () => getIntentionCalendarAction({ from: from as string, to: to as string }),
    enabled: Boolean(from && to),
    placeholderData: keepPreviousData,
  });
}

export function useIntentionList(filters: IntentionListQuery = {}, enabled = true) {
  return useQuery({
    queryKey: ['liturgy', 'list', filters],
    queryFn: () => listIntentionsAction(filters),
    enabled,
    placeholderData: keepPreviousData,
  });
}

/** Enabled only once a date and a Mass (slot or exception) are chosen. */
export function useReadingSheet(params: ReadingSheetQuery | undefined) {
  return useQuery({
    queryKey: ['liturgy', 'reading-sheet', params],
    queryFn: () => getReadingSheetAction(params as ReadingSheetQuery),
    enabled: Boolean(params?.date && (params.slot_id || params.exception_id)),
  });
}

export function useIntentionReport(from: string | undefined, to: string | undefined) {
  return useQuery({
    queryKey: ['liturgy', 'report', from, to],
    queryFn: () => getIntentionReportAction({ from: from as string, to: to as string }),
    enabled: Boolean(from && to),
    placeholderData: keepPreviousData,
  });
}

export function useCreateOfficeIntention() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: OfficeBookingPayload) => createOfficeIntentionAction(p),
    onSuccess: (res) => { if (res.success) invalidateBookings(qc); },
  });
}

export function useUpdateIntention() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; payload: UpdateBookingPayload }) => updateIntentionAction(v.id, v.payload),
    onSuccess: (res) => { if (res.success) invalidateBookings(qc); },
  });
}

export function useMarkIntentionsOffered() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: MarkOfferedPayload) => markIntentionsOfferedAction(p),
    onSuccess: (res) => { if (res.success) invalidateBookings(qc); },
  });
}
