'use server';

import { getRequest, patchRequest, postRequest } from '@/services/api';
import type { DayRecordStatus, Festival, OverlapRow } from '@/types/festival';

export interface FestivalDayPayload {
  /** Send back on an edit so the day keeps its calendar entry; leave out for a new day. */
  _id?: string;
  date: string;
  ceremony: string;
  time?: string;
  notes_ta?: string;
  notes_en?: string;
  title_ta?: string;
  title_en?: string;
  accepts_intentions?: boolean;
}

export interface FestivalPayload {
  /** null = the main church. */
  substation_id?: string | null;
  name_ta: string;
  name_en?: string;
  repeat_kind: 'yearly_date' | 'yearly_nth';
  days: FestivalDayPayload[];
  stop_repeat?: boolean;
}

export interface FestivalFilters {
  year?: number;
  /** 'main' = the main church. */
  substation_id?: string;
  series_id?: string;
  status?: string;
}

export async function listFestivalsAction(filters: FestivalFilters = {}) {
  const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== undefined && v !== '')) as Record<string, string>;
  return getRequest<Record<string, string>, Festival[]>('/festivals', params);
}
export async function festivalHistoryAction(seriesId: string) {
  return getRequest<undefined, Festival[]>(`/festivals/history/${seriesId}`);
}
export async function createFestivalAction(payload: FestivalPayload) {
  return postRequest<FestivalPayload, Festival>('/festivals', payload);
}
/** `confirm` on a confirmed festival accepts replacing the feast entries the new days overlap. */
export async function updateFestivalAction(id: string, payload: Partial<FestivalPayload> & { confirm?: boolean }) {
  return patchRequest<Partial<FestivalPayload> & { confirm?: boolean }, Festival>(`/festivals/${id}`, payload);
}
/** Without `confirm`, an overlap answers with the list of entries it would replace (res.overlaps). */
export async function confirmFestivalAction(id: string, confirm = false) {
  return postRequest<{ confirm: boolean }, Festival>(`/festivals/${id}/confirm`, { confirm });
}
/** A novena Mass with intentions booked refuses to go until `confirm` is true. */
export async function cancelFestivalAction(id: string, confirm = false) {
  return postRequest<{ confirm: boolean }, Festival>(`/festivals/${id}/cancel`, { confirm });
}
export async function nextYearFestivalAction(id: string) {
  return postRequest<undefined, Festival>(`/festivals/${id}/next-year`);
}
export async function overlapsFestivalAction(id: string) {
  return getRequest<undefined, OverlapRow[]>(`/festivals/${id}/overlaps`);
}
export async function recordFestivalDayAction(id: string, dayId: string, payload: { status: DayRecordStatus; note?: string }) {
  return patchRequest<typeof payload, Festival>(`/festivals/${id}/days/${dayId}/record`, payload);
}
