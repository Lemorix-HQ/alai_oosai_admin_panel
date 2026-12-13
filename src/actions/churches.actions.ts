'use server';

import { getRequest, patchRequest, postRequest } from '@/services/api';
import type { Church, ChurchPayload } from '@/src/types/church';

export async function listChurchesAction() {
  return getRequest<undefined, Church[]>('/churches');
}

export async function createChurchAction(payload: ChurchPayload) {
  return postRequest<ChurchPayload, unknown>('/substations', payload);
}

export async function updateChurchAction(id: string, payload: Partial<ChurchPayload>) {
  return patchRequest<Partial<ChurchPayload>, unknown>(`/substations/${id}`, payload);
}
