'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getGatheringRosterAction,
  getGatheringStatsAction,
  listAbsenteesAction,
  listGatheringsAction,
  recordAttendanceAction,
  rescheduleGatheringAction,
  setMeetingScheduleAction,
  type AbsenteesQuery,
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
