import {
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { getAdjustmentApi } from './adjustmentApiSelector';
import type {
  AdjustmentOption,
  AdjustmentRequest,
  AdjustmentRequestInput,
  AdjustmentRequestOptions,
  AdjustmentResolutionInput,
} from './types';

/**
 * Cache keys of the adjustment feature.
 *
 * @remarks
 * Every key starts with `'adjustments'`, so invalidating `adjustmentKeys.all`
 * refreshes every adjustment list at once after a create or resolve.
 */
export const adjustmentKeys = {
  /** Prefix shared by every adjustment query. */
  all: ['adjustments'] as const,
  /** Requests made by one client. */
  client: (clientId: string) => ['adjustments', 'client', clientId] as const,
  /** Requests addressed to one trainer. */
  trainer: (trainerId: string) => ['adjustments', 'trainer', trainerId] as const,
  /** Routines and trainers a client can choose from. */
  requestOptions: (clientId: string) => ['adjustments', 'request-options', clientId] as const,
  /** Routines a request can be resolved with. */
  resultingRoutines: (requestId: string) =>
    ['adjustments', 'resulting-routines', requestId] as const,
};

/**
 * Loads the requests made by a client.
 *
 * @param clientId - Authenticated client.
 * @returns TanStack Query state for the client's requests.
 */
export function useClientAdjustments(clientId: string): UseQueryResult<AdjustmentRequest[], Error> {
  return useQuery({
    queryKey: adjustmentKeys.client(clientId),
    queryFn: () => getAdjustmentApi().listForClient(clientId),
  });
}

/**
 * Loads only the requests addressed to a trainer.
 *
 * @param trainerId - Authenticated trainer.
 * @returns TanStack Query state for the trainer's requests.
 */
export function useTrainerAdjustments(
  trainerId: string,
): UseQueryResult<AdjustmentRequest[], Error> {
  return useQuery({
    queryKey: adjustmentKeys.trainer(trainerId),
    queryFn: () => getAdjustmentApi().listForTrainer(trainerId),
  });
}

/**
 * Loads the routines and trainers for the request form.
 *
 * @param clientId - Authenticated client.
 * @returns TanStack Query state for the form options.
 */
export function useAdjustmentRequestOptions(
  clientId: string,
): UseQueryResult<AdjustmentRequestOptions, Error> {
  return useQuery({
    queryKey: adjustmentKeys.requestOptions(clientId),
    queryFn: () => getAdjustmentApi().getRequestOptions(clientId),
  });
}

/**
 * Loads the routines a request can be resolved with.
 *
 * @remarks
 * Nothing is fetched while no request is selected (`skipToken`).
 *
 * @param requestId - Selected request, or `undefined` when none is selected.
 * @returns TanStack Query state for the resulting-routine options.
 */
export function useResultingRoutineOptions(
  requestId: string | undefined,
): UseQueryResult<AdjustmentOption[], Error> {
  return useQuery({
    queryKey: adjustmentKeys.resultingRoutines(requestId ?? ''),
    queryFn:
      requestId === undefined
        ? skipToken
        : () => getAdjustmentApi().getResultingRoutineOptions(requestId),
  });
}

/**
 * Creates a request for the client and refreshes the adjustment lists.
 *
 * @param clientId - Authenticated client.
 * @returns Mutation state for the create operation.
 */
export function useCreateAdjustmentRequest(
  clientId: string,
): UseMutationResult<AdjustmentRequest, Error, AdjustmentRequestInput> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => getAdjustmentApi().create(clientId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adjustmentKeys.all }),
  });
}

/** Variables of the resolve mutation. */
export interface ResolveAdjustmentVariables {
  /** Request being resolved. */
  requestId: string;
  /** Resolution entered by the trainer. */
  input: AdjustmentResolutionInput;
}

/**
 * Resolves a request on behalf of the trainer and refreshes the adjustment lists.
 *
 * @param trainerId - Authenticated trainer.
 * @returns Mutation state for the resolve operation.
 */
export function useResolveAdjustmentRequest(
  trainerId: string,
): UseMutationResult<AdjustmentRequest, Error, ResolveAdjustmentVariables> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ requestId, input }) => getAdjustmentApi().resolve(requestId, trainerId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adjustmentKeys.all }),
  });
}
