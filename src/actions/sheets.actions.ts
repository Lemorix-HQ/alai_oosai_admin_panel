'use server';

import { getRequest, patchRequest, postRequest } from '@/services/api';
import type { AnnouncementSheet, SheetSectionData } from '@/src/types/calendar';

export async function getSheetAction(sunday: string) {
  return getRequest<undefined, AnnouncementSheet>(`/announcement-sheets/${sunday}`);
}
export async function generateSheetAction(sunday: string, confirmReplace: boolean) {
  return postRequest<{ confirm_replace?: boolean }, AnnouncementSheet>(
    `/announcement-sheets/${sunday}/generate`, confirmReplace ? { confirm_replace: true } : {},
  );
}
export async function updateSheetAction(sunday: string, payload: { sections?: SheetSectionData[]; status?: 'draft' | 'final' }) {
  return patchRequest<typeof payload, AnnouncementSheet>(`/announcement-sheets/${sunday}`, payload);
}
export async function publishSheetAction(sunday: string) {
  return postRequest<undefined, { announcement_id: string }>(`/announcement-sheets/${sunday}/publish`);
}
