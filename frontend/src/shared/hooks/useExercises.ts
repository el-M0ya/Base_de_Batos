import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { getExerciseApi } from '../api/exerciseApiSelector';
import type {
  Exercise,
  ExerciseCatalogs,
  ExerciseClassificationInput,
  ExerciseCreateInput,
  ExerciseUpdateInput,
} from '../types/exercise';

/** Cache key for the exercise list. */
export const exercisesQueryKey = ['exercises'] as const;

/** Cache key for the exercise classification catalogs. */
export const exerciseCatalogsQueryKey = ['exercise-catalogs'] as const;

/**
 * Loads the exercise catalog.
 *
 * @returns TanStack Query state for the exercises.
 */
export function useExercises(): UseQueryResult<Exercise[], Error> {
  return useQuery({
    queryKey: exercisesQueryKey,
    queryFn: () => getExerciseApi().list(),
  });
}

/**
 * Loads the catalogs required by the exercise classification form.
 *
 * @returns TanStack Query state for the exercise catalogs.
 */
export function useExerciseCatalogs(): UseQueryResult<ExerciseCatalogs, Error> {
  return useQuery({
    queryKey: exerciseCatalogsQueryKey,
    queryFn: () => getExerciseApi().getCatalogs(),
  });
}

/**
 * Registers an exercise for the signed-in trainer and refreshes the list.
 *
 * @returns Mutation state for the registration.
 */
export function useCreateExercise(): UseMutationResult<Exercise, Error, ExerciseCreateInput> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input) => getExerciseApi().create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: exercisesQueryKey }),
  });
}

/**
 * Updates an exercise classification and refreshes the exercise list.
 *
 * @returns Mutation state for the classification update.
 */
export function useUpdateExerciseClassification(): UseMutationResult<
  Exercise,
  Error,
  { id: string; input: ExerciseClassificationInput }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }) => getExerciseApi().updateClassification(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: exercisesQueryKey }),
  });
}

/**
 * Updates an exercise name and description and refreshes the exercise list.
 *
 * @returns Mutation state for the update.
 */
export function useUpdateExercise(): UseMutationResult<
  Exercise,
  Error,
  { id: string; input: ExerciseUpdateInput }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }) => getExerciseApi().update(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: exercisesQueryKey }),
  });
}

/**
 * Deletes an exercise and refreshes the exercise list.
 *
 * @returns Mutation state for the deletion; the variable is the exercise id.
 */
export function useDeleteExercise(): UseMutationResult<void, Error, string> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => getExerciseApi().remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: exercisesQueryKey }),
  });
}
