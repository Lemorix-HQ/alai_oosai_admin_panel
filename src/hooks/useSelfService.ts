'use client';

import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useStaffRealtime } from '@/components/notifications/StaffRealtimeProvider';
import {
  deliverAccessCodeRequestAction,
  dismissAccessCodeRequestAction,
  getAccessCodeStatusAction,
  issueAccessCodeAction,
  listAccessCodeRequestsAction,
  releaseAccessCodeRequestAction,
  revokeAccessCodeAction,
  takeAccessCodeRequestAction,
  type AccessCodeRequestQuery,
} from '@/actions/self-service.actions';

export function useAccessCodeStatus(familyId: string, enabled = true) {
  return useQuery({
    queryKey: ['access-code', familyId],
    queryFn: () => getAccessCodeStatusAction(familyId),
    enabled: enabled && !!familyId,
    // Short, because the state changes when somebody else in the parish issues
    // or revokes one, and two people handing out codes at the same Anbiyam
    // meeting is the expected case rather than a rare one.
    staleTime: 15 * 1000,
  });
}

/**
 * The issued code is returned to the caller and deliberately NOT written into
 * the query cache: a reveal-once secret must not survive in memory that another
 * component can read, or reappear when this card is remounted. The caller holds
 * it in local state for as long as the panel is open.
 */
export function useIssueAccessCode(familyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => issueAccessCodeAction(familyId),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['access-code', familyId] });
      qc.invalidateQueries({ queryKey: ['audit'] });
      // Issuing clears any pending request for this family too — the backend
      // does it inside the same call, so the Code Issue Management list
      // needs refreshing regardless of which screen issued the code.
      qc.invalidateQueries({ queryKey: ['access-code-requests'] });
    },
  });
}

export function useRevokeAccessCode(familyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => revokeAccessCodeAction(familyId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['access-code', familyId] });
      qc.invalidateQueries({ queryKey: ['audit'] });
    },
  });
}

/** The Code Issue Management screen's list. */
export function useAccessCodeRequests(query: AccessCodeRequestQuery = {}) {
  const qc = useQueryClient();
  const { connected, onRefresh } = useStaffRealtime();

  // A colleague taking a request is what this screen must show without a
  // reload: the server pings when the list changes, and we fetch it again.
  useEffect(
    () =>
      onRefresh((topic) => {
        if (topic === 'access_code_requests' || topic === '*') {
          qc.invalidateQueries({ queryKey: ['access-code-requests'] });
        }
      }),
    [onRefresh, qc],
  );

  return useQuery({
    queryKey: ['access-code-requests', query],
    queryFn: () => listAccessCodeRequestsAction(query),
    // Poll only while the live line is down.
    staleTime: connected ? 5 * 60 * 1000 : 15 * 1000,
    refetchInterval: connected ? false : 15 * 1000,
  });
}

/**
 * The four row actions. Each refreshes the list whether it succeeded or
 * not — a refusal ("already taken by …") means this screen was stale.
 */
function useRequestAction<T>(fn: (id: string) => Promise<T>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['access-code-requests'] });
      qc.invalidateQueries({ queryKey: ['audit'] });
    },
  });
}

export const useTakeAccessCodeRequest = () => useRequestAction(takeAccessCodeRequestAction);
export const useReleaseAccessCodeRequest = () => useRequestAction(releaseAccessCodeRequestAction);
export const useDeliverAccessCodeRequest = () => useRequestAction(deliverAccessCodeRequestAction);
export const useDismissAccessCodeRequest = () => useRequestAction(dismissAccessCodeRequestAction);
