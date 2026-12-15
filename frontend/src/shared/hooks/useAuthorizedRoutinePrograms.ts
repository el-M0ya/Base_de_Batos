import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { getRoutineApi } from '../api/routinesApiSelector';
import { authorizedRoutineProgramsQueryKey } from '../queryKeys/routines';
import type { AuthorizedRoutineProgram } from '../types/routine';

/**
 * Loads the programs the signed-in trainer may generate or validate routines for.
 *
 * @remarks
 * Rutinas, Revisión de rutinas and the REP-04 report all read this list, so
 * they share one cached request.
 */
export function useAuthorizedRoutinePrograms(): UseQueryResult<AuthorizedRoutineProgram[], Error> {
  return useQuery({
    queryKey: authorizedRoutineProgramsQueryKey(),
    queryFn: () => getRoutineApi().listAuthorizedPrograms(),
  });
}
