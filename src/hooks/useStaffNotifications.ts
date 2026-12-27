'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  listStaffNotificationsAction,
  markAllStaffNotificationsReadAction,
  markStaffNotificationReadAction,
} from '@/actions/staff-notifications.actions';

const KEY = ['staff-notifications'];

export function useStaffNotifications() {
  return useQuery({
    queryKey: KEY,
    queryFn: listStaffNotificationsAction,
    staleTime: 60 * 1000,
  });
}

export function useMarkStaffNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => markStaffNotificationReadAction(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

export function useMarkAllStaffNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => markAllStaffNotificationsReadAction(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

/** For the bell: refetch when the socket delivers something new. */
export function useRefreshStaffNotifications() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: KEY });
}
