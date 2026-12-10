import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { getRoutineAssignmentApi } from './routineAssignmentApiSelector';
import type {
  AssignableRoutine,
  AssignmentInput,
  AssignmentOptions,
  ClientAssignment,
  ProgramOption,
} from './types';

/**
 * Cache keys of the routine assignment feature.
 *
 * @remarks
 * Every client's assignment list shares the `assignments` prefix, so creating
 * an assignment refreshes them all and leaves the options, routines and
 * enrolled programs cached.
 */
export const routineAssignmentKeys = {
  /** Prefix shared by every routine assignment query. */
  all: ['routine-assignment'] as const,
  /** Clients and programs offered by the screen. */
  options: ['routine-assignment', 'options'] as const,
  /** Every routine, for the picker and the table. */
  routines: ['routine-assignment', 'routines'] as const,
  /** Programs one client is enrolled in. */
  clientPrograms: (clientId: string) => ['routine-assignment', 'programs', clientId] as const,
  /** Prefix of every assignment list. */
  assignments: ['routine-assignment', 'assignments'] as const,
  /** Active assignments of one client. */
  clientAssignments: (clientId: string) => ['routine-assignment', 'assignments', clientId] as const,
};

/**
 * Loads the clients and programs the screen offers.
 *
 * @returns TanStack Query state for the options.
 */
export function useAssignmentOptions(): UseQueryResult<AssignmentOptions, Error> {
  return useQuery({
    queryKey: routineAssignmentKeys.options,
    queryFn: () => getRoutineAssignmentApi().getOptions(),
  });
}

/**
 * Loads every routine, for the picker and to describe the assigned ones.
 *
 * @returns TanStack Query state for the routine list.
 */
export function useAssignableRoutines(): UseQueryResult<AssignableRoutine[], Error> {
  return useQuery({
    queryKey: routineAssignmentKeys.routines,
    queryFn: () => getRoutineAssignmentApi().listRoutines(),
  });
}

/**
 * Loads the programs a client is enrolled in.
 *
 * @param clientId - Client picked by the administrator.
 * @returns TanStack Query state for the enrolled programs.
 */
export function useClientPrograms(clientId: string): UseQueryResult<ProgramOption[], Error> {
  return useQuery({
    queryKey: routineAssignmentKeys.clientPrograms(clientId),
    queryFn: () => getRoutineAssignmentApi().listClientPrograms(clientId),
  });
}

/**
 * Loads a client's active assignments.
 *
 * @param clientId - Client picked by the administrator.
 * @returns TanStack Query state for the assignments.
 */
export function useClientAssignments(clientId: string): UseQueryResult<ClientAssignment[], Error> {
  const normalizedClientId = clientId.trim();
  return useQuery({
    queryKey: routineAssignmentKeys.clientAssignments(normalizedClientId),
    enabled: normalizedClientId.length > 0,
    queryFn: () => getRoutineAssignmentApi().listClientAssignments(normalizedClientId),
  });
}

/**
 * Assigns a routine and refreshes the assignment lists.
 *
 * @returns Mutation state for the create operation.
 */
export function useCreateAssignment(): UseMutationResult<void, Error, AssignmentInput> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => getRoutineAssignmentApi().createAssignment(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: routineAssignmentKeys.assignments }),
  });
}
