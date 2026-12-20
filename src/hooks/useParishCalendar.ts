'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createCalendarEntryAction,
  deleteCalendarEntryAction,
  listCalendarEntriesAction,
  listCalendarMassesAction,
  updateCalendarEntryAction,
  type CalendarEntryPayload,
} from '@/actions/calendar.actions';
import { generateSheetAction, getSheetAction, publishSheetAction, updateSheetAction } from '@/actions/sheets.actions';
import type { ApiResponse } from '@/services/api';
import type { SheetSectionData } from '@/src/types/calendar';

export function useCalendarEntries(from: string | undefined, to: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ['parish-calendar', 'entries', from, to],
    queryFn: () => listCalendarEntriesAction(from as string, to as string),
    enabled: enabled && Boolean(from && to),
    placeholderData: keepPreviousData,
  });
}

/** Mass times for staff who may read the calendar but not the intention bookings. */
export function useCalendarMasses(from: string | undefined, to: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ['parish-calendar', 'masses', from, to],
    queryFn: () => listCalendarMassesAction(from as string, to as string),
    enabled: enabled && Boolean(from && to),
    placeholderData: keepPreviousData,
  });
}

export function useCreateCalendarEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: CalendarEntryPayload) => createCalendarEntryAction(p),
    onSuccess: (res) => { if (res.success) qc.invalidateQueries({ queryKey: ['parish-calendar'] }); },
  });
}
export function useUpdateCalendarEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; payload: Partial<CalendarEntryPayload> }) => updateCalendarEntryAction(v.id, v.payload),
    onSuccess: (res) => { if (res.success) qc.invalidateQueries({ queryKey: ['parish-calendar'] }); },
  });
}
export function useDeleteCalendarEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteCalendarEntryAction(id),
    onSuccess: (res) => { if (res.success) qc.invalidateQueries({ queryKey: ['parish-calendar'] }); },
  });
}

// ---- Sunday announcement sheet -------------------------------------------------------------

export const NO_SHEET = /No sheet for that Sunday/i;

export function useSheet(sunday: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ['announcement-sheet', sunday],
    queryFn: () => getSheetAction(sunday as string),
    enabled: enabled && Boolean(sunday),
  });
}
function useSheetMutation<V, R>(fn: (v: V) => Promise<ApiResponse<R>>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    // Success or not, the server's copy is the truth: a refused write often means the sheet moved on.
    onSettled: () => qc.invalidateQueries({ queryKey: ['announcement-sheet'] }),
  });
}
export function useGenerateSheet() {
  return useSheetMutation((v: { sunday: string; confirmReplace: boolean }) => generateSheetAction(v.sunday, v.confirmReplace));
}
export function useUpdateSheet() {
  return useSheetMutation((v: { sunday: string; payload: { sections?: SheetSectionData[]; status?: 'draft' | 'final' } }) => updateSheetAction(v.sunday, v.payload));
}
export function usePublishSheet() {
  const qc = useQueryClient();
  const m = useSheetMutation((sunday: string) => publishSheetAction(sunday));
  const { mutateAsync } = m;
  // Publishing creates an announcement, so the announcements list is stale too.
  const publish = async (sunday: string) => {
    const res = await mutateAsync(sunday);
    if (res.success) qc.invalidateQueries({ queryKey: ['admin-announcements'] });
    return res;
  };
  return { ...m, mutateAsync: publish };
}
