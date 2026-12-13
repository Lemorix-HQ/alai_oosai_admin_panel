'use server';

import { getRequest, patchRequest, postRequest } from '@/services/api';
import type { BannsDoc, DocState, IntentionsDoc, Pack, PackDoc, Schedule, ScheduleDayPatch } from '@/src/types/sunday';

export async function getPackAction(sunday: string) {
  return getRequest<undefined, Pack>(`/sunday-packs/${sunday}`);
}

export async function updatePackDocAction(sunday: string, doc: PackDoc, payload: Partial<Pick<DocState, 'status' | 'from' | 'to' | 'departed_only'>>) {
  return patchRequest<typeof payload, Pack>(`/sunday-packs/${sunday}/${doc}`, payload);
}

export async function getScheduleAction(sunday: string) {
  return getRequest<undefined, Schedule>(`/sunday-packs/${sunday}/schedule`);
}

export async function updateScheduleDayAction(date: string, payload: ScheduleDayPatch) {
  return patchRequest<ScheduleDayPatch, unknown>(`/schedule-days/${date}`, payload);
}

export async function lastLedAction(kind: 'anbiyam' | 'sodality', ref_id: string) {
  return getRequest<{ kind: string; ref_id: string }, { date: string | null }>('/schedule-leaders/last', { kind, ref_id });
}

export async function getBannsDocAction(sunday: string) {
  return getRequest<undefined, BannsDoc>(`/sunday-packs/${sunday}/banns`);
}

export async function getIntentionsDocAction(sunday: string, q: { from?: string; to?: string; departed_only?: boolean }) {
  const params = Object.fromEntries(Object.entries(q).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)]));
  return getRequest<Record<string, string>, IntentionsDoc>(`/sunday-packs/${sunday}/intentions`, params);
}

/** Cancels one dated Mass from the timetable. Without `confirm` a booked Mass answers 409. */
export async function cancelMassAction(payload: { date: string; slot_id: string; confirm?: boolean }) {
  return postRequest<typeof payload & { kind: 'cancelled' }, unknown>('/mass-slot-exceptions', { ...payload, kind: 'cancelled' });
}

/** Adds an extra Mass or service on one date. */
export async function addExtraMassAction(payload: { date: string; time: string; name_ta: string; substation_id?: string | null; row_type: 'mass' | 'service' }) {
  return postRequest<typeof payload & { kind: 'extra' }, unknown>('/mass-slot-exceptions', { ...payload, kind: 'extra' });
}

/** Moves one dated Mass within its day; its booked intentions move with it. */
export async function moveMassAction(payload: { date: string; slot_id?: string; exception_id?: string; time: string; substation_id?: string | null }) {
  return postRequest<typeof payload, { exception_id: string; moved: number }>('/mass-occurrences/move', payload);
}

/** Retires an extra Mass (the timetable change is undone). */
export async function retireExtraMassAction(id: string) {
  return patchRequest<{ is_active: false }, unknown>(`/mass-slot-exceptions/${id}`, { is_active: false });
}
