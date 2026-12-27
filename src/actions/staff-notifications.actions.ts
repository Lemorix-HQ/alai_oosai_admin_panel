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

/** The server's VAPID public key, or null when Web Push is not set up there. */
export async function getPushKeyAction() {
  return getRequest<undefined, { key: string | null }>('/staff-notifications/push-public-key');
}

export async function savePushSubscriptionAction(subscription: {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}) {
  return postRequest<typeof subscription, undefined>('/staff-notifications/push-subscription', subscription);
}

export async function removePushSubscriptionAction(endpoint: string) {
  return postRequest<{ endpoint: string }, undefined>('/staff-notifications/push-unsubscribe', { endpoint });
}
