import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { getRoutineApi } from '../../shared/api/routinesApiSelector';
import type { RoutineSummary } from '../../shared/types/routine';

/** Cache key for the routine list. */
export const routinesQueryKey = ['routines'] as const;

/**
 * Loads the list of routines (summary metadata for the table).
 *
 * @returns TanStack Query state for the routines.
 */
export function useRoutines(): UseQueryResult<RoutineSummary[], Error> {
  return useQuery({
    queryKey: routinesQueryKey,
    queryFn: () => getRoutineApi().listPending(),
  });
}
