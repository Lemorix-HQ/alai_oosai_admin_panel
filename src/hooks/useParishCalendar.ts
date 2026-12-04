'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createCalendarEntryAction,
  deleteCalendarEntryAction,
  listCalendarEntriesAction,
  updateCalendarEntryAction,
  type CalendarEntryPayload,
} from '@/actions/calendar.actions';

export function useCalendarEntries(from: string | undefined, to: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ['parish-calendar', 'entries', from, to],
    queryFn: () => listCalendarEntriesAction(from as string, to as string),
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
