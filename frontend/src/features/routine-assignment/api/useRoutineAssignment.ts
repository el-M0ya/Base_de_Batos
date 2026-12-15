import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import type { StaffRole } from '../../../shared/types/roles';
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
 * Every key carries the staff role, so an administrator's and a trainer's
 * data never share a cache entry. Every client's assignment list shares the
 * `assignments` prefix, so creating an assignment refreshes them all and
 * leaves the options, routines and enrolled programs cached.
 */
export const routineAssignmentKeys = {
  /** Prefix shared by every routine assignment query. */
  all: ['routine-assignment'] as const,
  /** Clients and programs offered to the role. */
  options: (role: StaffRole) => ['routine-assignment', 'options', role] as const,
  /** Routines the role sees, for the picker and the table. */
  routines: (role: StaffRole) => ['routine-assignment', 'routines', role] as const,
  /** Programs one client is enrolled in, as the role sees them. */
  clientPrograms: (role: StaffRole, clientId: string) =>
    ['routine-assignment', 'programs', role, clientId] as const,
  /** Prefix of every assignment list. */
  assignments: ['routine-assignment', 'assignments'] as const,
  /** Active assignments of one client, as the role sees them. */
  clientAssignments: (role: StaffRole, clientId: string) =>
    ['routine-assignment', 'assignments', role, clientId] as const,
};

/**
 * Loads the clients and the programs the role works with.
 *
 * @param role - Staff role of the session.
 * @returns TanStack Query state for the options.
 */
export function useAssignmentOptions(role: StaffRole): UseQueryResult<AssignmentOptions, Error> {
  return useQuery({
    queryKey: routineAssignmentKeys.options(role),
    queryFn: () => getRoutineAssignmentApi().getOptions(role),
  });
}

/**
 * Loads the routines the role sees, for the picker and to describe the assigned ones.
 *
 * @param role - Staff role of the session.
 * @returns TanStack Query state for the routine list.
 */
export function useAssignableRoutines(role: StaffRole): UseQueryResult<AssignableRoutine[], Error> {
  return useQuery({
    queryKey: routineAssignmentKeys.routines(role),
    queryFn: () => getRoutineAssignmentApi().listRoutines(role),
  });
}

/**
 * Loads the programs a client is enrolled in.
 *
 * @param role - Staff role of the session.
 * @param clientId - Client picked on the screen.
 * @returns TanStack Query state for the enrolled programs.
 */
export function useClientPrograms(
  role: StaffRole,
  clientId: string,
): UseQueryResult<ProgramOption[], Error> {
  return useQuery({
    queryKey: routineAssignmentKeys.clientPrograms(role, clientId),
    queryFn: () => getRoutineAssignmentApi().listClientPrograms(role, clientId),
  });
}

/**
 * Loads a client's active assignments.
 *
 * @param role - Staff role of the session.
 * @param clientId - Client picked on the screen.
 * @returns TanStack Query state for the assignments.
 */
export function useClientAssignments(
  role: StaffRole,
  clientId: string,
): UseQueryResult<ClientAssignment[], Error> {
  const normalizedClientId = clientId.trim();
  return useQuery({
    queryKey: routineAssignmentKeys.clientAssignments(role, normalizedClientId),
    enabled: normalizedClientId.length > 0,
    queryFn: () => getRoutineAssignmentApi().listClientAssignments(role, normalizedClientId),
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
