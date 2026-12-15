'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addExtraMassAction, cancelMassAction, getBannsDocAction, getIntentionsDocAction, getPackAction, getScheduleAction,
  lastLedAction, moveMassAction, retireExtraMassAction, updatePackDocAction, updateScheduleDayAction,
  createNoticeAction, dismissSuggestionAction, getAnnouncementsDocAction, listNoticesAction, noticeSuggestionsAction,
  publishDocAction, removeNoticeAction, updateNoticeAction, getWordingAction, updateWordingAction, getWeekHistoryAction,
} from '@/actions/sunday.actions';
import type { DocState, NoticePayload, PackDoc, ScheduleDayPatch } from '@/src/types/sunday';

export function usePack(sunday: string | undefined) {
  return useQuery({ queryKey: ['sunday-pack', sunday], queryFn: () => getPackAction(sunday!), enabled: !!sunday });
}

export function useUpdatePackDoc(sunday: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ doc, payload }: { doc: PackDoc; payload: Partial<Pick<DocState, 'status' | 'from' | 'to' | 'departed_only'>> }) =>
      updatePackDocAction(sunday, doc, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sunday-pack', sunday] }),
  });
}

export function useSchedule(sunday: string | undefined) {
  return useQuery({ queryKey: ['sunday-schedule', sunday], queryFn: () => getScheduleAction(sunday!), enabled: !!sunday });
}

/** Every change to a schedule touches the shared dates of two packs and maybe the Mass calendar. */
function useInvalidateSchedule() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ['sunday-schedule'] });
    // Leaders feed the announcements pages; a moved or cancelled Mass changes the intentions document.
    qc.invalidateQueries({ queryKey: ['sunday-announcements'] });
    qc.invalidateQueries({ queryKey: ['sunday-intentions'] });
    qc.invalidateQueries({ queryKey: ['liturgy'] });
    qc.invalidateQueries({ queryKey: ['mass-intentions'] });
  };
}

export function useUpdateScheduleDay() {
  const invalidate = useInvalidateSchedule();
  return useMutation({
    mutationFn: ({ date, payload }: { date: string; payload: ScheduleDayPatch }) => updateScheduleDayAction(date, payload),
    onSuccess: invalidate,
  });
}

export function useCancelMass() {
  const invalidate = useInvalidateSchedule();
  return useMutation({ mutationFn: cancelMassAction, onSuccess: invalidate });
}

export function useAddExtraMass() {
  const invalidate = useInvalidateSchedule();
  return useMutation({ mutationFn: addExtraMassAction, onSuccess: invalidate });
}

export function useMoveMass() {
  const invalidate = useInvalidateSchedule();
  return useMutation({ mutationFn: moveMassAction, onSuccess: invalidate });
}

export function useRetireExtraMass() {
  const invalidate = useInvalidateSchedule();
  return useMutation({ mutationFn: retireExtraMassAction, onSuccess: invalidate });
}

export function useLastLed(kind: 'anbiyam' | 'sodality' | undefined, ref_id: string | undefined) {
  return useQuery({
    queryKey: ['last-led', kind, ref_id],
    queryFn: () => lastLedAction(kind!, ref_id!),
    enabled: !!kind && !!ref_id,
  });
}

export function useIntentionsDoc(sunday: string | undefined, q: { from?: string; to?: string; departed_only?: boolean }) {
  return useQuery({
    queryKey: ['sunday-intentions', sunday, q],
    queryFn: () => getIntentionsDocAction(sunday!, q),
    enabled: !!sunday,
  });
}

export function useBannsDoc(sunday: string | undefined) {
  return useQuery({ queryKey: ['sunday-banns', sunday], queryFn: () => getBannsDocAction(sunday!), enabled: !!sunday });
}

/** Notices, suggestions and the announcements pages all move together. */
function useInvalidateNotices(sunday: string) {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ['sunday-notices', sunday] });
    qc.invalidateQueries({ queryKey: ['sunday-suggestions', sunday] });
    qc.invalidateQueries({ queryKey: ['sunday-announcements'] });
  };
}

export function useNotices(sunday: string | undefined) {
  return useQuery({ queryKey: ['sunday-notices', sunday], queryFn: () => listNoticesAction(sunday!), enabled: !!sunday });
}

export function useSuggestions(sunday: string | undefined) {
  return useQuery({ queryKey: ['sunday-suggestions', sunday], queryFn: () => noticeSuggestionsAction(sunday!), enabled: !!sunday });
}

export function useAnnouncementsDoc(sunday: string | undefined) {
  return useQuery({ queryKey: ['sunday-announcements', sunday], queryFn: () => getAnnouncementsDocAction(sunday!), enabled: !!sunday });
}

export function useCreateNotice(sunday: string) {
  const invalidate = useInvalidateNotices(sunday);
  return useMutation({ mutationFn: (p: NoticePayload) => createNoticeAction(p), onSuccess: invalidate });
}

export function useUpdateNotice(sunday: string) {
  const invalidate = useInvalidateNotices(sunday);
  return useMutation({ mutationFn: ({ id, payload }: { id: string; payload: Partial<NoticePayload> }) => updateNoticeAction(id, payload), onSuccess: invalidate });
}

export function useRemoveNotice(sunday: string) {
  const invalidate = useInvalidateNotices(sunday);
  return useMutation({ mutationFn: (id: string) => removeNoticeAction(id, sunday), onSuccess: invalidate });
}

export function useDismissSuggestion(sunday: string) {
  const invalidate = useInvalidateNotices(sunday);
  return useMutation({ mutationFn: (entryId: string) => dismissSuggestionAction(sunday, entryId), onSuccess: invalidate });
}

export function usePublishDoc(sunday: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (doc: 'schedule' | 'announcements') => publishDocAction(sunday, doc),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sunday-pack', sunday] }),
  });
}

export function useWordingList() {
  return useQuery({ queryKey: ['wording'], queryFn: () => getWordingAction(), staleTime: 60 * 1000 });
}

export function useUpdateWording() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (changes: Record<string, string | null>) => updateWordingAction(changes),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['wording'] });
      // Every document prints these lines.
      for (const k of ['sunday-schedule', 'sunday-banns', 'sunday-announcements', 'sunday-intentions', 'sunday-suggestions']) {
        qc.invalidateQueries({ queryKey: [k] });
      }
    },
  });
}

/** The parish's wording: its own line where set, else the default; {placeholders} filled in. */
export function useWording() {
  const lines = useWordingList().data?.data ?? [];
  const byKey = new Map(lines.map((l) => [l.key, l.value_ta || l.default_ta]));
  return (key: string, fallback: string, vars: Record<string, string | number> = {}) =>
    (byKey.get(key) ?? fallback).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

/** printTime in the parish's words for the times of day. */
export function usePrintTime() {
  const w = useWording();
  return (hhmm: string | null | undefined) => {
    if (!hhmm) return '';
    const [h, m] = hhmm.split(':').map(Number);
    const part = h === 0 ? w('time.midnight', 'நள்ளிரவு') : h < 12 ? w('time.morning', 'காலை') : h === 12 ? w('time.noon', 'மதியம்') : w('time.evening', 'மாலை');
    return `${part} ${h % 12 === 0 ? 12 : h % 12}.${String(m).padStart(2, '0')}`;
  };
}

export function useWeekHistory(sunday: string | undefined, enabled: boolean) {
  return useQuery({ queryKey: ['sunday-history', sunday], queryFn: () => getWeekHistoryAction(sunday!), enabled: !!sunday && enabled });
}
