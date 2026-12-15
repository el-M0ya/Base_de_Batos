import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import type { StaffRole } from '../../../shared/types/roles';
import { getProgramAccessApi } from './programAccessApiSelector';
import type {
  AuthorizationFilter,
  AuthorizationInput,
  AuthorizationKey,
  ClientEnrollment,
  EnrollmentInput,
  EnrollmentOptions,
  ProgramAccessOptions,
  TrainerAuthorization,
} from './types';

/**
 * Cache keys of the program-access feature.
 *
 * @remarks
 * Authorization lists share the `authorizations` prefix and enrollment lists
 * the `enrollments` one, so a mutation refreshes every list of its kind at
 * once (whatever filter or client it was loaded with) and leaves the rest.
 */
export const programAccessKeys = {
  /** Prefix shared by every program-access query. */
  all: ['program-access'] as const,
  /** Trainers, clients and programs offered in the forms. */
  options: ['program-access', 'options'] as const,
  /** Clients and programs the enrollment screen offers to the role. */
  enrollmentOptions: (role: StaffRole) => ['program-access', 'enrollment-options', role] as const,
  /** Prefix of every authorization list. */
  authorizations: ['program-access', 'authorizations'] as const,
  /** Authorization list loaded with one filter. */
  authorizationList: (filter: AuthorizationFilter) =>
    ['program-access', 'authorizations', filter] as const,
  /** Prefix of every enrollment list. */
  enrollments: ['program-access', 'enrollments'] as const,
  /** Enrollments of one client, as the role sees them. */
  clientEnrollments: (role: StaffRole, clientId: string) =>
    ['program-access', 'enrollments', role, clientId] as const,
};

/**
 * Loads the trainers, clients and programs for the forms and filters.
 *
 * @returns TanStack Query state for the form options.
 */
export function useProgramAccessOptions(): UseQueryResult<ProgramAccessOptions, Error> {
  return useQuery({
    queryKey: programAccessKeys.options,
    queryFn: () => getProgramAccessApi().getOptions(),
  });
}

/**
 * Loads the authorizations that match a filter.
 *
 * @remarks
 * While a new filter loads, the previous list stays on screen instead of a
 * spinner, so changing a filter does not make the table jump.
 *
 * @param filter - Trainer and program to filter by; empty for all.
 * @returns TanStack Query state for the authorization list.
 */
export function useAuthorizations(
  filter: AuthorizationFilter,
): UseQueryResult<TrainerAuthorization[], Error> {
  return useQuery({
    queryKey: programAccessKeys.authorizationList(filter),
    queryFn: () => getProgramAccessApi().listAuthorizations(filter),
    placeholderData: keepPreviousData,
  });
}

/**
 * Loads the clients and the programs the role may enroll them in.
 *
 * @param role - Staff role of the session.
 * @returns TanStack Query state for the options.
 */
export function useEnrollmentOptions(role: StaffRole): UseQueryResult<EnrollmentOptions, Error> {
  return useQuery({
    queryKey: programAccessKeys.enrollmentOptions(role),
    queryFn: () => getProgramAccessApi().getEnrollmentOptions(role),
  });
}

/**
 * Loads a client's enrollments, as the role sees them.
 *
 * @param role - Staff role of the session.
 * @param clientId - Client picked on the screen.
 * @returns TanStack Query state for the enrollments.
 */
export function useClientEnrollments(
  role: StaffRole,
  clientId: string,
): UseQueryResult<ClientEnrollment[], Error> {
  return useQuery({
    queryKey: programAccessKeys.clientEnrollments(role, clientId),
    queryFn: () => getProgramAccessApi().listClientEnrollments(role, clientId),
  });
}

/**
 * Creates an authorization and refreshes the authorization lists.
 *
 * @returns Mutation state for the create operation.
 */
export function useCreateAuthorization(): UseMutationResult<void, Error, AuthorizationInput> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => getProgramAccessApi().createAuthorization(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: programAccessKeys.authorizations }),
  });
}

/**
 * Updates the scope and period of an authorization and refreshes the lists.
 *
 * @returns Mutation state for the update operation.
 */
export function useUpdateAuthorization(): UseMutationResult<void, Error, AuthorizationInput> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => getProgramAccessApi().updateAuthorization(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: programAccessKeys.authorizations }),
  });
}

/**
 * Revokes an authorization and refreshes the authorization lists.
 *
 * @returns Mutation state for the delete operation.
 */
export function useDeleteAuthorization(): UseMutationResult<void, Error, AuthorizationKey> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (key) => getProgramAccessApi().deleteAuthorization(key),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: programAccessKeys.authorizations }),
  });
}

/**
 * Enrolls a client and refreshes the enrollment lists.
 *
 * @returns Mutation state for the create operation.
 */
export function useCreateEnrollment(): UseMutationResult<void, Error, EnrollmentInput> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => getProgramAccessApi().createEnrollment(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: programAccessKeys.enrollments }),
  });
}
