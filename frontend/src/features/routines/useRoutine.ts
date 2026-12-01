import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { getRoutineApi } from '../../shared/api/routinesApiSelector';
import type { Routine } from '../../shared/types/routine';

/** Cache key for a single routine detail. */
export const routineQueryKey = (id: number) => ['routine', id] as const;

/**
 * Loads a complete routine by identifier (header, parameters, composition, JSONB structure).
 *
 * @param id - Routine identifier.
 * @returns TanStack Query state for the routine.
 */
export function useRoutine(id: number): UseQueryResult<Routine, Error> {
  return useQuery({
    queryKey: routineQueryKey(id),
    queryFn: () => getRoutineApi().getRoutine(id),
    enabled: id !== undefined && id > 0,
  });
}
