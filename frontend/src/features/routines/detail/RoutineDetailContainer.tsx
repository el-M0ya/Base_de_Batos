import { useParams } from 'react-router-dom';
import { ApiError } from '../../../shared/api/apiError';
import { useAuth } from '../../../shared/auth/useAuth';
import { useAccountNames } from '../../../shared/hooks/useAccountNames';
import { useAuthorizedRoutinePrograms } from '../../../shared/hooks/useAuthorizedRoutinePrograms';
import { useRoutineDetail } from '../api/useRoutines';
import { useExercises } from '../../../shared/hooks/useExercises';
import { useMuscleGroups } from '../../../shared/hooks/useMuscleGroups';
import { useSubmitRoutineForReview } from '../../../shared/hooks/useSubmitRoutineForReview';
import { routineSubmitErrorMessage } from '../../../shared/i18n/routineSubmitErrorMessage';
import { useRoutineValidations } from '../../routines-review/api/useRoutineReview';
import { RoutineDetailView } from './RoutineDetailView';

/**
 * Coordinates routine and catalog queries for the detail view.
 *
 * @remarks
 * Drafts get "Enviar a revisión" for trainers who generate routines; the
 * backend only accepts it from the routine's creator and explains otherwise.
 */
export function RoutineDetailContainer() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const submission = useSubmitRoutineForReview();
  const routineQuery = useRoutineDetail(id);
  const validationsQuery = useRoutineValidations(Number(id));
  const exercisesQuery = useExercises();
  const muscleGroupsQuery = useMuscleGroups();
  // Same cache as the routine list, so the program name is usually already there.
  const programsQuery = useAuthorizedRoutinePrograms();
  const routine = routineQuery.data;
  const accountNames = useAccountNames(
    routine === undefined
      ? []
      : [
          routine.idTrainerCreator,
          ...(validationsQuery.data ?? []).map((validation) => validation.idReviewer),
        ],
  );
  const programName = programsQuery.data?.find(
    (program) => program.id === routine?.idWorkoutProgram,
  )?.name;

  const isMissingRoutine =
    routineQuery.error instanceof ApiError && routineQuery.error.status === 404;
  // Only the routine decides the page: a failed history (e.g. the backend has
  // no `/validations` route yet) shows its error inside its own panel.
  const state = routineQuery.isLoading
    ? 'loading'
    : routineQuery.isError
      ? isMissingRoutine
        ? 'not-found'
        : 'error'
      : routineQuery.data === undefined
        ? 'not-found'
        : 'ready';
  const canSubmit =
    routine?.status === 'DRAFT' &&
    user?.role === 'trainer' &&
    user.capabilities.can_generate === true;

  const historyState = validationsQuery.isLoading
    ? 'loading'
    : validationsQuery.isError
      ? 'error'
      : 'ready';

  return (
    <RoutineDetailView
      routine={routine}
      programName={programName}
      accountNames={accountNames}
      exercises={exercisesQuery.data ?? []}
      muscleGroups={muscleGroupsQuery.data ?? []}
      validations={validationsQuery.data ?? []}
      state={state}
      isRetrying={routineQuery.isFetching}
      onRetry={() => {
        void routineQuery.refetch();
        void validationsQuery.refetch();
      }}
      historyState={historyState}
      isRetryingHistory={validationsQuery.isFetching}
      onRetryHistory={() => void validationsQuery.refetch()}
      submit={
        canSubmit || submission.isSuccess
          ? {
              onSubmit: () => routine !== undefined && submission.mutate(routine.id),
              isSubmitting: submission.isPending,
              isSubmitted: submission.isSuccess,
              error: submission.isError ? routineSubmitErrorMessage(submission.error) : undefined,
            }
          : undefined
      }
    />
  );
}
