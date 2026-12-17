import { useMutation, useQueryClient, type UseMutationResult } from '@tanstack/react-query';
import { getRoutineApi } from '../api/routinesApiSelector';
import { pendingReviewsQueryKey } from '../queryKeys/routines';
import type { ResubmitRoutineOutput } from '../types/routine';

/**
 * Sends a draft routine to the review queue ("Enviar a revisión").
 *
 * @remarks
 * Generated routines start as drafts, so their creator sends them to review
 * from the generation result or from the routine detail. On success every
 * routine query and the pending-review list are refreshed, so the new status
 * shows everywhere.
 *
 * @returns Mutation state; the variable is the routine id.
 */
export function useSubmitRoutineForReview(): UseMutationResult<
  ResubmitRoutineOutput,
  Error,
  number
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => getRoutineApi().submitForReview(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['routines'] }),
        queryClient.invalidateQueries({ queryKey: pendingReviewsQueryKey }),
      ]);
    },
  });
}
