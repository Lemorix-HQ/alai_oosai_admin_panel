'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  cancelFestivalAction, confirmFestivalAction, createFestivalAction, festivalHistoryAction, listFestivalsAction,
  nextYearFestivalAction, recordFestivalDayAction, updateFestivalAction,
  type FestivalFilters, type FestivalPayload,
} from '@/actions/festival.actions';
import type { DayRecordStatus } from '@/types/festival';

// A festival changes what the parish calendar shows, so both caches are refreshed together.
const refresh = (qc: ReturnType<typeof useQueryClient>) => {
  qc.invalidateQueries({ queryKey: ['festivals'] });
  qc.invalidateQueries({ queryKey: ['parish-calendar'] });
};

export function useFestivals(filters: FestivalFilters = {}, enabled = true) {
  return useQuery({
    queryKey: ['festivals', 'list', filters],
    queryFn: () => listFestivalsAction(filters),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useFestivalHistory(seriesId: string | undefined) {
  return useQuery({
    queryKey: ['festivals', 'history', seriesId],
    queryFn: () => festivalHistoryAction(seriesId as string),
    enabled: Boolean(seriesId),
  });
}

export function useCreateFestival() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: FestivalPayload) => createFestivalAction(p),
    onSuccess: (res) => { if (res.success) refresh(qc); },
  });
}
export function useUpdateFestival() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; payload: Partial<FestivalPayload> & { confirm?: boolean } }) => updateFestivalAction(v.id, v.payload),
    onSuccess: (res) => { if (res.success) refresh(qc); },
  });
}
export function useConfirmFestival() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; confirm?: boolean }) => confirmFestivalAction(v.id, v.confirm),
    onSuccess: (res) => { if (res.success) refresh(qc); },
  });
}
export function useCancelFestival() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (v: { id: string; confirm?: boolean }) => cancelFestivalAction(v.id, v.confirm), onSuccess: (res) => { if (res.success) refresh(qc); } });
}
export function useNextYearFestival() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => nextYearFestivalAction(id), onSuccess: (res) => { if (res.success) refresh(qc); } });
}
export function useRecordFestivalDay() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; dayId: string; status: DayRecordStatus; note?: string }) =>
      recordFestivalDayAction(v.id, v.dayId, { status: v.status, note: v.note }),
    onSuccess: (res) => { if (res.success) refresh(qc); },
  });
}
