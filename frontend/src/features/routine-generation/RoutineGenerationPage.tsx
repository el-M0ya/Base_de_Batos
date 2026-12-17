import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSubmitRoutineForReview } from '../../shared/hooks/useSubmitRoutineForReview';
import { messages } from '../../shared/i18n/messages';
import { routineSubmitErrorMessage } from '../../shared/i18n/routineSubmitErrorMessage';
import { routineGenerationErrorMessage } from './api/routineGenerationErrorMessage';
import {
  useExerciseNames,
  useGenerateRoutine,
  useGenerationPrograms,
  useProgramMuscleGroups,
} from './api/useRoutineGeneration';
import {
  initialGenerationFormValues,
  toGenerateRoutineInput,
  validateGenerationForm,
  type GenerationFormErrors,
  type GenerationFormValues,
} from './generationForm';
import { RoutineGenerationView } from './RoutineGenerationView';

/**
 * Container of the routine generation screen (E6-04).
 *
 * @remarks
 * Loads the programs, the selected program's muscle groups and, after a
 * success, the exercise names; owns the form values and sends the request.
 * The values stay here while the result card is shown, so "Generar otra"
 * (which only resets the mutation) brings the form back with the same
 * settings. The new routine is a draft; "Enviar a revisión" on the result
 * sends it to the review queue. Field errors appear after the first submit attempt and then
 * follow every change. The route only lets in trainers with the
 * `can_generate` capability; the backend still checks each program.
 */
export function RoutineGenerationPage() {
  const navigate = useNavigate();
  const programsQuery = useGenerationPrograms();
  const [values, setValues] = useState<GenerationFormValues>(initialGenerationFormValues);
  const [errors, setErrors] = useState<GenerationFormErrors>({});
  const [hasTriedSubmit, setHasTriedSubmit] = useState(false);

  const programId = values.programId === '' ? null : Number(values.programId);
  const muscleGroupsQuery = useProgramMuscleGroups(programId);
  const generation = useGenerateRoutine();
  const routine = generation.data;
  const exerciseNamesQuery = useExerciseNames(routine !== undefined);
  const submission = useSubmitRoutineForReview();

  /** Back to the form with the same settings, forgetting the last result and submission. */
  function handleGenerateAnother() {
    generation.reset();
    submission.reset();
  }

  /** Stores the new values and, once the user has tried to submit, re-checks them. */
  function handleChange(next: GenerationFormValues) {
    setValues(next);
    if (hasTriedSubmit) setErrors(validateGenerationForm(next));
  }

  /** Validates the values and, when they are fine, generates the routine. */
  function handleSubmit() {
    const found = validateGenerationForm(values);
    setHasTriedSubmit(true);
    setErrors(found);
    if (Object.keys(found).length === 0) generation.mutate(toGenerateRoutineInput(values));
  }

  /** Name of the routine's program, from the list the trainer picked it from. */
  function programName(id: number): string {
    return (
      programsQuery.data?.programs.find((program) => program.id === id)?.name ??
      messages.routineGeneration.result.programFallback(id)
    );
  }

  return (
    <RoutineGenerationView
      programs={programsQuery.data}
      programsError={programsQuery.isError}
      onRetryPrograms={() => void programsQuery.refetch()}
      isRetryingPrograms={programsQuery.isFetching}
      form={{
        values,
        errors,
        muscleGroups: muscleGroupsQuery.data,
        muscleGroupsLoading: muscleGroupsQuery.isLoading,
        muscleGroupsError: muscleGroupsQuery.isError,
        isGenerating: generation.isPending,
        onChange: handleChange,
        onSubmit: handleSubmit,
      }}
      generationError={
        generation.isError ? routineGenerationErrorMessage(generation.error) : undefined
      }
      onDismissError={() => generation.reset()}
      result={
        routine === undefined || generation.variables === undefined
          ? undefined
          : {
              routine,
              programName: programName(routine.idWorkoutProgram),
              intensity: generation.variables.targetIntensity,
              exerciseNames: exerciseNamesQuery.data,
              onGenerateAnother: handleGenerateAnother,
              onViewRoutine: () => navigate(`/routines/${encodeURIComponent(routine.id)}`),
              onSubmitForReview: () => submission.mutate(routine.id),
              isSubmitting: submission.isPending,
              isSubmitted: submission.isSuccess,
              submitError: submission.isError
                ? routineSubmitErrorMessage(submission.error)
                : undefined,
            }
      }
    />
  );
}
