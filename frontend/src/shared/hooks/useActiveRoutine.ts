import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { getActiveRoutineApi } from '../api/activeRoutineApiSelector';
import type { ActiveRoutine } from '../types/activeRoutine';

/**
 * Loads the client's active routine.
 *
 * @param clientId - Authenticated client.
 * @returns TanStack Query state; `data` is `null` when the client has no routine.
 */
export function useActiveRoutine(clientId: string): UseQueryResult<ActiveRoutine | null, Error> {
  return useQuery({
    queryKey: ['active-routine', clientId],
    queryFn: () => getActiveRoutineApi().getActiveRoutine(clientId),
  });
}
