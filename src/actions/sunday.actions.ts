'use server';

import { deleteRequest, getRequest, patchRequest, postRequest, putRequest } from '@/services/api';
import type {
  AnnouncementsDoc, BannsDoc, DocState, IntentionsDoc, NoticePayload, Pack, PackDoc, Schedule, ScheduleDayPatch, SundayNotice, WordingLine, HistoryEntry,
} from '@/src/types/sunday';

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
export async function retireExtraMassAction({ id, confirm }: { id: string; confirm?: boolean }) {
  return patchRequest<{ is_active: false; confirm?: boolean }, unknown>(`/mass-slot-exceptions/${id}`, { is_active: false, ...(confirm ? { confirm } : {}) });
}

export async function listNoticesAction(sunday: string) {
  return getRequest<{ sunday: string }, SundayNotice[]>('/sunday-notices', { sunday });
}

export async function createNoticeAction(payload: NoticePayload) {
  return postRequest<NoticePayload, SundayNotice>('/sunday-notices', payload);
}

export async function updateNoticeAction(id: string, payload: Partial<NoticePayload>) {
  return patchRequest<Partial<NoticePayload>, SundayNotice>(`/sunday-notices/${id}`, payload);
}

/** Removes an item from this Sunday on: a standing item ends the Sunday before and stays on earlier ones. */
export async function removeNoticeAction(id: string, fromSunday: string) {
  return deleteRequest<unknown>(`/sunday-notices/${id}?from_sunday=${fromSunday}`);
}

export async function noticeSuggestionsAction(sunday: string) {
  return getRequest<undefined, { entry_id: string; text_ta: string }[]>(`/sunday-packs/${sunday}/notice-suggestions`);
}

export async function dismissSuggestionAction(sunday: string, entryId: string) {
  return postRequest<Record<string, never>, unknown>(`/sunday-packs/${sunday}/notice-suggestions/${entryId}/dismiss`, {});
}

export async function getAnnouncementsDocAction(sunday: string) {
  return getRequest<undefined, AnnouncementsDoc>(`/sunday-packs/${sunday}/announcements`);
}

export async function publishDocAction(sunday: string, doc: 'schedule' | 'announcements') {
  return postRequest<Record<string, never>, { announcement_id: string; republished: boolean }>(`/sunday-packs/${sunday}/${doc}/publish`, {});
}

export async function getWordingAction() {
  return getRequest<undefined, WordingLine[]>('/wording');
}

/** `{ key: text }` saves a line; `{ key: null }` returns it to the default. */
export async function updateWordingAction(changes: Record<string, string | null>) {
  return putRequest<Record<string, string | null>, WordingLine[]>('/wording', changes);
}

export async function getWeekHistoryAction(sunday: string) {
  return getRequest<undefined, HistoryEntry[]>(`/sunday-packs/${sunday}/history`);
}
