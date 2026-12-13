'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createChurchAction, listChurchesAction, updateChurchAction } from '@/actions/churches.actions';
import type { ChurchPayload } from '@/src/types/church';

export function useChurches() {
  return useQuery({ queryKey: ['churches'], queryFn: () => listChurchesAction() });
}

function useInvalidate() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ['churches'] });
    qc.invalidateQueries({ queryKey: ['substations'] });
  };
}

export function useCreateChurch() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (payload: ChurchPayload) => createChurchAction(payload), onSuccess: invalidate });
}

export function useUpdateChurch() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<ChurchPayload> }) => updateChurchAction(id, payload),
    onSuccess: invalidate,
  });
}
