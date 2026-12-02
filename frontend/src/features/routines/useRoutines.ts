import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { getRoutineApi } from './routineApiSelector';
import type { AuthorizedRoutineProgram, EntityId, RoutineDetail, RoutineSummary } from './types';

function normalizeRoutineId(identifier: EntityId | null | undefined): string | null {
  if (typeof identifier === 'number') {
    return Number.isSafeInteger(identifier) && identifier > 0 ? String(identifier) : null;
  }

  if (typeof identifier !== 'string' || !/^\d+$/.test(identifier)) {
    return null;
  }

  const numericIdentifier = Number(identifier);
  return Number.isSafeInteger(numericIdentifier) && numericIdentifier > 0
    ? String(numericIdentifier)
    : null;
}

/** Centralized cache keys for routine list and detail queries. */
export const routineQueryKeys = {
  /** Root namespace shared by routine queries. */
  all: ['routines'] as const,
  /** Prefix shared by all routine list queries. */
  lists: () => [...routineQueryKeys.all, 'list'] as const,
  /** Cache key for the authenticated trainer's authorized program options. */
  authorizedPrograms: () => [...routineQueryKeys.all, 'authorized-programs'] as const,
  /** Cache key for one program's routine list. */
  listByProgram: (programId: EntityId | null | undefined) =>
    [...routineQueryKeys.lists(), normalizeRoutineId(programId)] as const,
  /** Prefix shared by all routine detail queries. */
  details: () => [...routineQueryKeys.all, 'detail'] as const,
  /** Cache key for one routine's detail. */
  detail: (routineId: EntityId | null | undefined) =>
    [...routineQueryKeys.details(), normalizeRoutineId(routineId)] as const,
};

/** Loads programs authorized for the authenticated trainer. */
export function useAuthorizedRoutinePrograms(): UseQueryResult<AuthorizedRoutineProgram[], Error> {
  return useQuery({
    queryKey: routineQueryKeys.authorizedPrograms(),
    queryFn: () => getRoutineApi().listAuthorizedPrograms(),
  });
}

/**
 * Loads routines for a training program.
 *
 * @param programId - Positive numeric or digit-string program identifier.
 * @returns TanStack Query state for the program's routines.
 */
export function useRoutines(programId?: EntityId | null): UseQueryResult<RoutineSummary[], Error> {
  const normalizedProgramId = normalizeRoutineId(programId);

  return useQuery({
    queryKey: routineQueryKeys.listByProgram(programId),
    enabled: normalizedProgramId !== null,
    queryFn: () => {
      if (normalizedProgramId === null) {
        throw new Error('Se requiere un identificador válido del programa.');
      }
      return getRoutineApi().listByProgram(normalizedProgramId);
    },
  });
}

/**
 * Loads the complete routine detail.
 *
 * @param routineId - Positive numeric or digit-string routine identifier.
 * @returns TanStack Query state for the routine detail.
 */
export function useRoutineDetail(
  routineId?: EntityId | null,
): UseQueryResult<RoutineDetail, Error> {
  const normalizedRoutineId = normalizeRoutineId(routineId);

  return useQuery({
    queryKey: routineQueryKeys.detail(routineId),
    enabled: normalizedRoutineId !== null,
    queryFn: () => {
      if (normalizedRoutineId === null) {
        throw new Error('Se requiere un identificador válido de rutina.');
      }
      return getRoutineApi().getById(normalizedRoutineId);
    },
  });
}
