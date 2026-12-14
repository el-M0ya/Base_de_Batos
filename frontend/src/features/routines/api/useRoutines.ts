import { useQueries, useQuery, type UseQueryResult } from '@tanstack/react-query';
import { ApiError } from '../../../shared/api/apiError';
import { getRoutineApi } from '../../../shared/api/routinesApiSelector';
import {
  activeClientRoutineQueryKey,
  normalizeRoutineClientId,
} from '../../../shared/queryKeys/routines';
import type {
  AuthorizedRoutineProgram,
  Routine,
  RoutineSummary,
} from '../../../shared/types/routine';

type EntityId = string | number;

function normalizeRoutineId(identifier: EntityId | null | undefined): number | null {
  if (typeof identifier !== 'number' && typeof identifier !== 'string') {
    return null;
  }
  const normalized = Number(identifier);
  return Number.isSafeInteger(normalized) && normalized > 0 ? normalized : null;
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
  /** Cache key for routines created by the authenticated trainer. */
  myRoutines: () => [...routineQueryKeys.all, 'my-routines'] as const,
  /** Prefix shared by all routine detail queries. */
  details: () => [...routineQueryKeys.all, 'detail'] as const,
  /** Cache key for one routine's detail. */
  detail: (routineId: EntityId | null | undefined) =>
    [...routineQueryKeys.details(), normalizeRoutineId(routineId)] as const,
  /** Cache key for the routine assigned to one client. */
  activeClient: activeClientRoutineQueryKey,
};

/** Loads programs authorized for the authenticated trainer. */
export function useAuthorizedRoutinePrograms(): UseQueryResult<AuthorizedRoutineProgram[], Error> {
  return useQuery({
    queryKey: routineQueryKeys.authorizedPrograms(),
    queryFn: () => getRoutineApi().listAuthorizedPrograms(),
  });
}

/** Combined state of the routine lists of several programs. */
export interface ProgramsRoutinesResult {
  /** Routines of every program whose list has loaded. */
  data: RoutineSummary[];
  /** True while any program list is loading for the first time. */
  isLoading: boolean;
  /** True when any program list failed. */
  isError: boolean;
  /** Refetches only the program lists that failed. */
  refetch: () => void;
}

/**
 * Loads the routines of several training programs in parallel and merges them.
 *
 * @remarks
 * The backend only lists routines per program (`GET /training-programs/{id}/routines`),
 * so "all routines" is one query per program. Each query reuses the per-program cache key.
 */
export function useRoutinesForPrograms(programIds: EntityId[]): ProgramsRoutinesResult {
  const validIds = programIds
    .map(normalizeRoutineId)
    .filter((programId): programId is number => programId !== null);

  return useQueries({
    queries: validIds.map((programId) => ({
      queryKey: routineQueryKeys.listByProgram(programId),
      queryFn: () => getRoutineApi().listByProgram(programId),
    })),
    combine: (results) => ({
      data: results.flatMap((result) => result.data ?? []),
      isLoading: results.some((result) => result.isLoading),
      isError: results.some((result) => result.isError),
      refetch: () => {
        results.filter((result) => result.isError).forEach((result) => void result.refetch());
      },
    }),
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
  const normalizedClientId = normalizeRoutineClientId(clientId);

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

/** Loads all routines created by the authenticated trainer (for /routines/creator). */
export function useMyRoutines(): UseQueryResult<RoutineSummary[], Error> {
  return useQuery({
    queryKey: routineQueryKeys.myRoutines(),
    queryFn: () => getRoutineApi().listByCreator(),
  });
}
