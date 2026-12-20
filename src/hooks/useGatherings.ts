'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getGatheringRosterAction,
  getGatheringStatsAction,
  listAbsenteesAction,
  listFamilyAbsenteesAction,
  listGatheringHistoryAction,
  listPendingGatheringsAction,
  sendBackGatheringAction,
  verifyGatheringAction,
  listGatheringsAction,
  recordAttendanceAction,
  rescheduleGatheringAction,
  setMeetingScheduleAction,
  type AbsenteesQuery,
  type GatheringHistoryQuery,
  type GatheringMonthQuery,
  type GatheringStatsQuery,
  type RecordAttendancePayload,
  type ReschedulePayload,
} from '@/actions/gatherings.actions';
import type { MeetingSchedule } from '@/src/types';

function invalidateGatherings(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ['gatherings'] });
  qc.invalidateQueries({ queryKey: ['anbiyams'] });
}

export function useGatheringMonth(q: GatheringMonthQuery, enabled = true) {
  return useQuery({
    enabled,
    queryKey: ['gatherings', 'month', q],
    queryFn: () => listGatheringsAction(q),
  });
}

export function useGatheringRoster(anbiyamId: string | undefined, period: string | undefined) {
  return useQuery({
    queryKey: ['gatherings', 'roster', anbiyamId, period],
    queryFn: () => getGatheringRosterAction(anbiyamId as string, period as string),
    enabled: Boolean(anbiyamId && period),
  });
}

export function useRecordAttendance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { anbiyamId: string; period: string; payload: RecordAttendancePayload }) =>
      recordAttendanceAction(v.anbiyamId, v.period, v.payload),
    onSuccess: (res) => {
      if (res.success) invalidateGatherings(qc);
    },
  });
}

export function useReschedule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { anbiyamId: string; period: string; payload: ReschedulePayload }) =>
      rescheduleGatheringAction(v.anbiyamId, v.period, v.payload),
    onSuccess: (res) => {
      if (res.success) invalidateGatherings(qc);
    },
  });
}

export function useGatheringStats(q: GatheringStatsQuery = {}) {
  return useQuery({
    queryKey: ['gatherings', 'stats', q],
    queryFn: () => getGatheringStatsAction(q),
    // A filter change keeps the old charts on screen while the new slice loads.
    placeholderData: keepPreviousData,
  });
}

export function useAbsentees(q: AbsenteesQuery | undefined) {
  return useQuery({
    queryKey: ['gatherings', 'absentees', q],
    queryFn: () => listAbsenteesAction(q as AbsenteesQuery),
    enabled: Boolean(q?.anbiyam_id),
  });
}

export function useSetMeetingSchedule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { anbiyamId: string; schedule: MeetingSchedule | null }) =>
      setMeetingScheduleAction(v.anbiyamId, v.schedule),
    onSuccess: (res) => {
      if (res.success) invalidateGatherings(qc);
    },
  });
}

export function useFamilyAbsentees(q: AbsenteesQuery | undefined) {
  return useQuery({
    queryKey: ['gatherings', 'absentees', 'family', q],
    queryFn: () => listFamilyAbsenteesAction(q as AbsenteesQuery),
    enabled: Boolean(q?.anbiyam_id),
  });
}

export function useGatheringHistory(q: GatheringHistoryQuery | undefined) {
  return useQuery({
    queryKey: ['gatherings', 'history', q],
    queryFn: () => listGatheringHistoryAction(q as GatheringHistoryQuery),
    enabled: Boolean(q?.anbiyam_id),
  });
}

export function usePendingGatherings(enabled = true) {
  return useQuery({
    enabled,
    queryKey: ['gatherings', 'pending'],
    queryFn: () => listPendingGatheringsAction(),
  });
}

export function useVerifyGathering() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { anbiyamId: string; period: string }) => verifyGatheringAction(v.anbiyamId, v.period),
    onSuccess: (res) => {
      if (res.success) invalidateGatherings(qc);
    },
  });
}

export function useSendBackGathering() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { anbiyamId: string; period: string; reason: string }) =>
      sendBackGatheringAction(v.anbiyamId, v.period, v.reason),
    onSuccess: (res) => {
      if (res.success) invalidateGatherings(qc);
    },
  });
}
