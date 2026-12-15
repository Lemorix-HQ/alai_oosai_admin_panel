'use server';

import { getRequest, patchRequest, postRequest } from '@/services/api';
import type {
  IntentionBooking,
  IntentionCalendar,
  IntentionList,
  IntentionReason,
  IntentionReport,
  IntentionTemplate,
  MassSlot,
  MassSlotException,
  ReadingSheet,
} from '@/types/liturgy';

/** Drops undefined/empty values: the GET helper turns params into a query string as-is. */
function clean<Q extends object>(q: Q): Record<string, string> {
  return Object.fromEntries(
    Object.entries(q).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, String(v)]),
  );
}

// ------------------------------------------------------------- config payloads

export interface MassSlotPayload {
  weekday: number;
  time: string;
  substation_id?: string | null;
  name_ta: string;
  name_en?: string;
  accepts_intentions?: boolean;
  max_names?: number | null;
  is_active?: boolean;
  recurrence?: 'weekly' | 'monthly';
  week_of_month?: number | null;
  row_type?: 'mass' | 'service';
}

export interface MassSlotExceptionPayload {
  date: string;
  kind: 'extra' | 'cancelled';
  /** Required to cancel a Mass. */
  slot_id?: string;
  /** Required for an extra Mass. */
  time?: string;
  substation_id?: string | null;
  name_ta?: string;
  name_en?: string;
  accepts_intentions?: boolean;
  max_names?: number | null;
  note_ta?: string;
  note_en?: string;
  row_type?: 'mass' | 'service';
  /** Cancelling a Mass that has intentions booked needs it (the server answers 409 otherwise). */
  confirm?: boolean;
}

/** The kind and the slot are fixed once made. */
export type MassSlotExceptionUpdate = Partial<Omit<MassSlotExceptionPayload, 'kind' | 'slot_id'>> & { is_active?: boolean; confirm?: boolean };

export interface IntentionReasonPayload {
  name_ta: string;
  name_en?: string;
  sort_order?: number;
  is_active?: boolean;
}

export interface IntentionTemplatePayload {
  name_ta: string;
  name_en?: string;
  names_per_set: number;
  /** Integer paise. */
  price_per_set: number;
  max_sets: number;
  masses_count: number;
  reason_ids?: string[];
  cutoff_hours: number;
  is_active?: boolean;
}

// ------------------------------------------------------------------ mass slots

export async function listMassSlotsAction() {
  return getRequest<undefined, MassSlot[]>('/mass-slots');
}
export async function createMassSlotAction(payload: MassSlotPayload) {
  return postRequest<MassSlotPayload, MassSlot>('/mass-slots', payload);
}
export async function updateMassSlotAction(id: string, payload: Partial<MassSlotPayload>) {
  return patchRequest<Partial<MassSlotPayload>, MassSlot>(`/mass-slots/${id}`, payload);
}

// ------------------------------------------------------------------ exceptions

export async function listSlotExceptionsAction() {
  return getRequest<undefined, MassSlotException[]>('/mass-slot-exceptions');
}
export async function createSlotExceptionAction(payload: MassSlotExceptionPayload) {
  return postRequest<MassSlotExceptionPayload, MassSlotException>('/mass-slot-exceptions', payload);
}
export async function updateSlotExceptionAction(id: string, payload: MassSlotExceptionUpdate) {
  return patchRequest<MassSlotExceptionUpdate, MassSlotException>(`/mass-slot-exceptions/${id}`, payload);
}

// --------------------------------------------------------------------- reasons

export async function listIntentionReasonsAction() {
  return getRequest<undefined, IntentionReason[]>('/intention-reasons');
}
export async function createIntentionReasonAction(payload: IntentionReasonPayload) {
  return postRequest<IntentionReasonPayload, IntentionReason>('/intention-reasons', payload);
}
export async function updateIntentionReasonAction(id: string, payload: Partial<IntentionReasonPayload>) {
  return patchRequest<Partial<IntentionReasonPayload>, IntentionReason>(`/intention-reasons/${id}`, payload);
}

// ------------------------------------------------------------------- templates

export async function listIntentionTemplatesAction() {
  return getRequest<undefined, IntentionTemplate[]>('/intention-templates');
}
export async function createIntentionTemplateAction(payload: IntentionTemplatePayload) {
  return postRequest<IntentionTemplatePayload, IntentionTemplate>('/intention-templates', payload);
}
export async function updateIntentionTemplateAction(id: string, payload: Partial<IntentionTemplatePayload>) {
  return patchRequest<Partial<IntentionTemplatePayload>, IntentionTemplate>(`/intention-templates/${id}`, payload);
}

// ------------------------------------------------------------------- bookings

export interface RangeQuery {
  from: string;
  to: string;
}

export async function getIntentionCalendarAction(query: RangeQuery) {
  return getRequest<Record<string, string>, IntentionCalendar>('/mass-intentions/calendar', clean(query));
}

export interface IntentionListQuery {
  date?: string;
  slot_id?: string;
  exception_id?: string;
  source?: 'app' | 'office';
  status?: 'confirmed' | 'offered' | 'cancelled';
  page?: number;
  limit?: number;
}

export async function listIntentionsAction(query: IntentionListQuery = {}) {
  return getRequest<Record<string, string>, IntentionList>('/mass-intentions', clean(query));
}

export interface OfficeBookingPayload {
  date: string;
  slot_id?: string;
  exception_id?: string;
  template_id: string;
  reason_id: string;
  sets: number;
  names: { member_id?: string; name_ta: string; name_en?: string }[];
  requested_by_name_ta: string;
  requested_by_phone?: string;
  /** Omit for a non-parishioner. */
  family_id?: string;
  receipt_number: string;
}

export async function createOfficeIntentionAction(payload: OfficeBookingPayload) {
  return postRequest<OfficeBookingPayload, IntentionBooking>('/mass-intentions', payload);
}

/** Change names or cancel, not both at once. */
export interface UpdateBookingPayload {
  names?: { member_id?: string; name_ta: string; name_en?: string }[];
  cancel_reason?: string;
}

export async function updateIntentionAction(id: string, payload: UpdateBookingPayload) {
  return patchRequest<UpdateBookingPayload, IntentionBooking>(`/mass-intentions/${id}`, payload);
}

export interface MarkOfferedPayload {
  date: string;
  slot_id?: string;
  exception_id?: string;
}

export async function markIntentionsOfferedAction(payload: MarkOfferedPayload) {
  return postRequest<MarkOfferedPayload, { updated: number }>('/mass-intentions/mark-offered', payload);
}

export interface ReadingSheetQuery {
  date: string;
  slot_id?: string;
  exception_id?: string;
}

export async function getReadingSheetAction(query: ReadingSheetQuery) {
  return getRequest<Record<string, string>, ReadingSheet>('/mass-intentions/reading-sheet', clean(query));
}

export async function getIntentionReportAction(query: RangeQuery) {
  return getRequest<Record<string, string>, IntentionReport>('/mass-intentions/report', clean(query));
}
