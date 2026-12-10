import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { getRoutineApi } from '../../../shared/api/routinesApiSelector';
import type {
  AuthorizedRoutineProgram,
  GenerateRoutineInput,
  Routine,
} from '../../../shared/types/routine';
import { getRoutineGenerationApi } from './routineGenerationApiSelector';
import type { ProgramMuscleGroup } from './types';

/** Cache keys of the routine-generation feature. */
export const routineGenerationKeys = {
  /** Prefix shared by every generation query. */
  all: ['routine-generation'] as const,
  /** Programs offered in the form. */
  programs: ['routine-generation', 'programs'] as const,
  /** Muscle groups of one program. */
  muscleGroups: (programId: number) => ['routine-generation', 'muscle-groups', programId] as const,
  /** Exercise names used by the result card. */
  exerciseNames: ['routine-generation', 'exercise-names'] as const,
};

/**
 * Prefix of the routine queries of the `routines` feature (lists and details).
 *
 * @remarks
 * Written out because features cannot import each other; it must match
 * `routineQueryKeys.all` in `features/routines/api/useRoutines.ts`.
 */
const ROUTINE_QUERIES_PREFIX = ['routines'] as const;

/** Programs the form offers, and whether they are known to allow generation. */
export interface GenerationPrograms {
  /** Programs to offer, sorted as the backend sends them. */
  programs: AuthorizedRoutineProgram[];
  /**
   * `true` when every program says whether it allows generation, so the list
   * has been filtered; `false` when the backend does not report it and the
   * list may include validate-only programs.
   */
  verified: boolean;
}

/**
 * Keeps the programs where the trainer may generate routines.
 *
 * @remarks
 * Programs that report `canGenerate: false` are dropped. When the backend
 * does not send the flag (today it doesn't), every program is kept and the
 * form warns that generation may be refused; the backend still answers 403.
 *
 * @param programs - Authorized programs of the trainer.
 * @returns The programs to offer and whether the list is verified.
 */
export function selectGenerationPrograms(programs: AuthorizedRoutineProgram[]): GenerationPrograms {
  return {
    programs: programs.filter((program) => program.canGenerate !== false),
    verified: programs.every((program) => program.canGenerate !== undefined),
  };
}

/**
 * Loads the programs offered in the generation form.
 *
 * @returns TanStack Query state with the programs and whether they are verified.
 */
export function useGenerationPrograms(): UseQueryResult<GenerationPrograms, Error> {
  return useQuery({
    queryKey: routineGenerationKeys.programs,
    queryFn: () => getRoutineApi().listAuthorizedPrograms(),
    select: selectGenerationPrograms,
  });
}

/**
 * Loads the muscle groups covered by the selected program.
 *
 * @param programId - Selected program, or `null` while none is chosen.
 * @returns TanStack Query state; idle while no program is selected.
 */
export function useProgramMuscleGroups(
  programId: number | null,
): UseQueryResult<ProgramMuscleGroup[], Error> {
  return useQuery({
    queryKey: routineGenerationKeys.muscleGroups(programId ?? 0),
    queryFn: () => getRoutineGenerationApi().listProgramMuscleGroups(programId ?? 0),
    enabled: programId !== null,
  });
}

/**
 * Loads exercise names to show the exercises of a generated routine.
 *
 * @param enabled - Whether there is a routine to name; the catalog is not
 * fetched until then.
 * @returns TanStack Query state with the names indexed by exercise id.
 */
export function useExerciseNames(
  enabled: boolean,
): UseQueryResult<ReadonlyMap<number, string>, Error> {
  return useQuery({
    queryKey: routineGenerationKeys.exerciseNames,
    queryFn: () => getRoutineGenerationApi().getExerciseNames(),
    enabled,
  });
}

/**
 * Generates a routine and refreshes the routine lists and details.
 *
 * @returns Mutation state for the generation request.
 */
export function useGenerateRoutine(): UseMutationResult<Routine, Error, GenerateRoutineInput> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => getRoutineApi().generateRoutine(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ROUTINE_QUERIES_PREFIX }),
  });
}
