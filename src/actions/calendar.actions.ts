'use server';

import { deleteRequest, getRequest, patchRequest, postRequest } from '@/services/api';
import type { BannsDetails, CalendarEntry } from '@/types/calendar';

export interface CalendarEntryPayload {
  date: string;
  end_date?: string | null;
  /** null clears the time on edit. */
  time?: string | null;
  substation_id?: string | null;
  category: string;
  title_ta: string;
  title_en?: string;
  details_ta?: string;
  details_en?: string;
  announce_on_sunday?: boolean;
  show_in_app?: boolean;
  banns?: Partial<BannsDetails>;
}

export async function listCalendarEntriesAction(from: string, to: string) {
  return getRequest<Record<string, string>, CalendarEntry[]>('/calendar-entries', { from, to });
}
export async function createCalendarEntryAction(payload: CalendarEntryPayload) {
  return postRequest<CalendarEntryPayload, CalendarEntry>('/calendar-entries', payload);
}
export async function updateCalendarEntryAction(id: string, payload: Partial<CalendarEntryPayload>) {
  return patchRequest<Partial<CalendarEntryPayload>, CalendarEntry>(`/calendar-entries/${id}`, payload);
}
export async function deleteCalendarEntryAction(id: string) {
  return deleteRequest<unknown>(`/calendar-entries/${id}`);
}
