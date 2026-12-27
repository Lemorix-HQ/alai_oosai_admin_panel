'use server';

import { getRequest, postRequest } from '@/services/api';
import type { StaffNotificationList } from '@/src/types';

/** A one-minute ticket the browser presents to the /staff socket. */
export async function getSocketTicketAction() {
  return postRequest<undefined, { ticket: string; expires_in: number }>(
    '/staff-notifications/socket-ticket',
  );
}

export async function listStaffNotificationsAction() {
  return getRequest<undefined, StaffNotificationList>('/staff-notifications');
}

export async function markStaffNotificationReadAction(id: string) {
  return postRequest<undefined, undefined>(`/staff-notifications/${id}/read`);
}

export async function markAllStaffNotificationsReadAction() {
  return postRequest<undefined, undefined>('/staff-notifications/read-all');
}
