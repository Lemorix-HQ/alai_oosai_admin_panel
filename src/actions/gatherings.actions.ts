'use server';

import { getRequest, patchRequest, putRequest } from '@/services/api';
import type {
  Absentee,
  ApiResponse,
  Anbiyam,
  GatheringRoster,
  GatheringRow,
  GatheringStats,
  MeetingSchedule,
} from '@/src/types';

/**
 * The read routes return the payload itself (an array or an object) rather than
 * `{ success, data }`, so api.ts hands back the bare payload on success and
 * `{ success: false, message }` on failure. Normalise to ApiResponse so callers
 * treat every gathering action the same way.
 */
function normalise<T>(raw: unknown): ApiResponse<T> {
  if (raw && typeof raw === 'object' && !Array.isArray(raw) && (raw as { success?: unknown }).success === false) {
    return raw as ApiResponse<T>;
  }
  return { success: true, message: '', data: raw as T };
}

/** Drops undefined values: the GET helper turns params into a query string as-is. */
function clean<Q extends object>(q: Q): Record<string, string> {
  return Object.fromEntries(
    Object.entries(q).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)]),
  );
}

export interface GatheringMonthQuery {
  period: string;
  mandalam_id?: string;
  anbiyam_id?: string;
}

export async function listGatheringsAction(query: GatheringMonthQuery) {
  return normalise<GatheringRow[]>(await getRequest('/gatherings', clean(query)));
}

export async function getGatheringRosterAction(anbiyamId: string, period: string) {
  return normalise<GatheringRoster>(await getRequest(`/gatherings/${anbiyamId}/${period}`));
}

export interface RecordAttendancePayload {
  meeting_date: string;
  attendee_ids: string[];
  host_family_id?: string;
  notes?: string;
}

export async function recordAttendanceAction(anbiyamId: string, period: string, payload: RecordAttendancePayload) {
  return putRequest<RecordAttendancePayload, GatheringRoster>(`/gatherings/${anbiyamId}/${period}`, payload);
}

export type ReschedulePayload =
  | { action: 'move'; meeting_date: string }
  | { action: 'cancel'; cancel_reason: string };

export async function rescheduleGatheringAction(anbiyamId: string, period: string, payload: ReschedulePayload) {
  return patchRequest<ReschedulePayload, GatheringRoster>(`/gatherings/${anbiyamId}/${period}`, payload);
}

export interface GatheringStatsQuery {
  from?: string;
  to?: string;
  mandalam_id?: string;
  anbiyam_id?: string;
}

export async function getGatheringStatsAction(query: GatheringStatsQuery = {}) {
  return normalise<GatheringStats>(await getRequest('/gatherings/stats', clean(query)));
}

export interface AbsenteesQuery {
  anbiyam_id: string;
  last?: number;
}

export async function listAbsenteesAction(query: AbsenteesQuery) {
  return normalise<Absentee[]>(await getRequest('/gatherings/absentees', clean(query)));
}

/** `null` clears the schedule. */
export async function setMeetingScheduleAction(anbiyamId: string, schedule: MeetingSchedule | null) {
  return patchRequest<{ schedule: MeetingSchedule | null }, Anbiyam>(`/anbiyams/${anbiyamId}/meeting-schedule`, {
    schedule,
  });
}
