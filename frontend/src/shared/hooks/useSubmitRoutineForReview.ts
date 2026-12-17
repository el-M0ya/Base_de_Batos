import {
  useMutation,
  useQueryClient,
  type QueryClient,
  type UseMutationResult,
} from '@tanstack/react-query';
import { getRoutineApi } from '../api/routinesApiSelector';
import { pendingReviewsQueryKey } from '../queryKeys/routines';
import type { ResubmitRoutineOutput } from '../types/routine';

/** Refreshes every routine query, the pending-review list and the review histories. */
async function refreshAfterSubmission(queryClient: QueryClient): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['routines'] }),
    queryClient.invalidateQueries({ queryKey: pendingReviewsQueryKey }),
    queryClient.invalidateQueries({ queryKey: ['routine-validations'] }),
  ]);
}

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
    onSuccess: () => refreshAfterSubmission(queryClient),
  });
}

/**
 * Sends a rejected routine back to the review queue ("Reenviar a revisión").
 *
 * @remarks
 * Only the creator may do it and the backend ignores observations, so none
 * are sent. Refreshes the same queries as {@link useSubmitRoutineForReview}.
 *
 * @returns Mutation state; the variable is the routine id.
 */
export function useResubmitRejectedRoutine(): UseMutationResult<
  ResubmitRoutineOutput,
  Error,
  number
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => getRoutineApi().resubmitRoutine(id, { id }),
    onSuccess: () => refreshAfterSubmission(queryClient),
  });
}
