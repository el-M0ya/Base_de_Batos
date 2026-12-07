import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { ApiError } from '../../shared/api/apiError';
import { getRoutineApi } from '../../shared/api/routinesApiSelector';
import type { AuthorizedRoutineProgram, Routine, RoutineSummary } from '../../shared/types/routine';

type EntityId = string | number;

function normalizeRoutineId(identifier: EntityId | null | undefined): number | null {
  if (typeof identifier !== 'number' && typeof identifier !== 'string') {
    return null;
  }
  const normalized = Number(identifier);
  return Number.isSafeInteger(normalized) && normalized > 0 ? normalized : null;
}

function normalizeClientId(identifier: EntityId | null | undefined): string | null {
  if (typeof identifier === 'string') {
    const normalized = identifier.trim();
    return normalized.length > 0 ? normalized : null;
  }
  if (typeof identifier === 'number' && Number.isSafeInteger(identifier) && identifier > 0) {
    return String(identifier);
  }
  return null;
}

/** Centralized cache keys for routine list and detail queries. */
export const routineQueryKeys = {
  /** Root namespace shared by routine queries. */
  all: ['routines'] as const,
  /** Prefix shared by all program-specific list queries. */
  lists: () => [...routineQueryKeys.all, 'list'] as const,
  /** Cache key for authorized program options. */
  authorizedPrograms: () => [...routineQueryKeys.all, 'authorized-programs'] as const,
  /** Cache key for one program's routine list. */
  listByProgram: (programId: EntityId | null | undefined) =>
    [...routineQueryKeys.lists(), normalizeRoutineId(programId)] as const,
  /** Cache key for routines pending review. */
  pending: () => [...routineQueryKeys.all, 'pending'] as const,
  /** Prefix shared by all routine detail queries. */
  details: () => [...routineQueryKeys.all, 'detail'] as const,
  /** Cache key for one routine's detail. */
  detail: (routineId: EntityId | null | undefined) =>
    [...routineQueryKeys.details(), normalizeRoutineId(routineId)] as const,
  /** Cache key for the routine assigned to one client. */
  activeClient: (clientId: EntityId | null | undefined) =>
    [...routineQueryKeys.all, 'active-client', normalizeClientId(clientId)] as const,
};

/** Loads programs authorized for the authenticated trainer. */
export function useAuthorizedRoutinePrograms(): UseQueryResult<AuthorizedRoutineProgram[], Error> {
  return useQuery({
    queryKey: routineQueryKeys.authorizedPrograms(),
    queryFn: () => getRoutineApi().listAuthorizedPrograms(),
  });
}

/** Loads routines associated with a selected training program. */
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

/** Loads routines pending review for the routine creator page. */
export function usePendingRoutines(): UseQueryResult<RoutineSummary[], Error> {
  return useQuery({
    queryKey: routineQueryKeys.pending(),
    queryFn: () => getRoutineApi().listPending(),
  });
}

/** Loads the complete routine detail. */
export function useRoutineDetail(routineId?: EntityId | null): UseQueryResult<Routine, Error> {
  const normalizedRoutineId = normalizeRoutineId(routineId);

  return useQuery({
    queryKey: routineQueryKeys.detail(routineId),
    enabled: normalizedRoutineId !== null,
    queryFn: () => {
      if (normalizedRoutineId === null) {
        throw new Error('Se requiere un identificador válido de rutina.');
      }
      return getRoutineApi().getRoutine(normalizedRoutineId);
    },
  });
}

/** Loads the active routine for the client whose ID comes from the auth session. */
export function useClientActiveRoutine(clientId?: EntityId | null): UseQueryResult<Routine, Error> {
  const normalizedClientId = normalizeClientId(clientId);

  return useQuery({
    queryKey: routineQueryKeys.activeClient(clientId),
    enabled: normalizedClientId !== null,
    retry: (failureCount, error) =>
      !(error instanceof ApiError && error.status === 404) && failureCount < 1,
    queryFn: () => {
      if (normalizedClientId === null) {
        throw new Error('Se requiere un identificador válido del cliente.');
      }
      return getRoutineApi().getActiveRoutineForClient(normalizedClientId);
    },
  });
}
