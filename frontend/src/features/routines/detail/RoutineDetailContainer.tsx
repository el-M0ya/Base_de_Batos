import { useParams } from 'react-router-dom';
import { ApiError } from '../../../shared/api/apiError';
import { useAccountNames } from '../../../shared/hooks/useAccountNames';
import { useAuthorizedRoutinePrograms } from '../../../shared/hooks/useAuthorizedRoutinePrograms';
import { useRoutineDetail } from '../api/useRoutines';
import { useExercises } from '../../../shared/hooks/useExercises';
import { useMuscleGroups } from '../../../shared/hooks/useMuscleGroups';
import { useRoutineValidations } from '../../routines-review/api/useRoutineReview';
import { RoutineDetailView } from './RoutineDetailView';

/** Coordinates routine and catalog queries for the detail view. */
export function RoutineDetailContainer() {
  const { id } = useParams<{ id: string }>();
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
    />
  );
}
