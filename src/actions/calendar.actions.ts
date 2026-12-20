'use server';

import { deleteRequest, getRequest, patchRequest, postRequest } from '@/services/api';
import type { BannsDetails, CalendarEntry } from '@/types/calendar';
import type { CalendarMassTime, ClashChoice } from '@/types/liturgy';

/** A Mass that changes on the entry's day. null on an edit takes it off; leaving it out keeps it. */
export interface MassChangePayload {
  time: string;
  substation_id?: string | null;
  replaces?: { church_scope: 'one'; substation_id: string | null; mass_ordinal: number } | null;
  accepts_intentions: boolean;
  repeat: 'once' | 'yearly_date' | 'yearly_nth';
  clash_choices?: ClashChoice[];
  /** Booked intentions are affected: the server answers 409 with a count until this is true. */
  confirm?: boolean;
  bookings_action?: 'keep' | 'move' | 'cancel';
}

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
  mass_change?: MassChangePayload | null;
}

export async function listCalendarEntriesAction(from: string, to: string) {
  return getRequest<Record<string, string>, CalendarEntry[]>('/calendar-entries', { from, to });
}
/** Mass times only (calendar.read); booking counts come from the Mass-intentions calendar. */
export async function listCalendarMassesAction(from: string, to: string) {
  return getRequest<Record<string, string>, { days: { date: string; masses: CalendarMassTime[] }[] }>('/calendar-entries/masses', { from, to });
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
