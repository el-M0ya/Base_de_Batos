import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { getRoutineApi } from '../../../shared/api/routinesApiSelector';
import type {
  ReplaceRoutineInput,
  ReplaceRoutineOutput,
  ResubmitRoutineInput,
  ResubmitRoutineOutput,
  ReviewRoutineInput,
  ReviewRoutineOutput,
  RoutineSummary,
  RoutineValidation,
} from '../../../shared/types/routine';

import { pendingReviewsQueryKey } from '../../../shared/queryKeys/routines';

/** Cache key for the pending-review list; shared so other features can refresh it. */
export { pendingReviewsQueryKey };

/** Cache key for the validation history of a routine. */
export const routineValidationsQueryKey = (id: number) => ['routine-validations', id] as const;

/**
 * Loads the list of routines pending review for the authenticated reviewer.
 *
 * @returns TanStack Query state for the pending reviews.
 */
export function usePendingReviews(): UseQueryResult<RoutineSummary[], Error> {
  return useQuery({
    queryKey: pendingReviewsQueryKey,
    queryFn: () => getRoutineApi().listPending(),
  });
}

/**
 * Loads the validation history of a routine.
 *
 * @param id - Routine identifier.
 * @returns TanStack Query state for the validations.
 */
export function useRoutineValidations(id: number): UseQueryResult<RoutineValidation[], Error> {
  return useQuery({
    queryKey: routineValidationsQueryKey(id),
    queryFn: () => getRoutineApi().listValidations(id),
    enabled: id !== undefined && id > 0,
  });
}

/**
 * Registers an approval or rejection decision for a pending routine.
 *
 * @returns Mutation state for the review decision.
 */
export function useReviewRoutine(): UseMutationResult<
  ReviewRoutineOutput,
  Error,
  { id: number; input: ReviewRoutineInput }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }) => getRoutineApi().reviewRoutine(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: pendingReviewsQueryKey });
    },
  });
}

/**
 * Requests a successor routine for a reviewed routine.
 *
 * @returns Mutation state for the replacement request.
 */
export function useReplaceRoutine(): UseMutationResult<
  ReplaceRoutineOutput,
  Error,
  { id: number; input: ReplaceRoutineInput }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }) => getRoutineApi().replaceRoutine(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: pendingReviewsQueryKey });
    },
  });
}

/**
 * Resubmits a rejected routine for a new review cycle.
 *
 * @returns Mutation state for the resubmission.
 */
export function useResubmitRoutine(): UseMutationResult<
  ResubmitRoutineOutput,
  Error,
  { id: number; input: ResubmitRoutineInput }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }) => getRoutineApi().resubmitRoutine(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: pendingReviewsQueryKey });
    },
  });
}
