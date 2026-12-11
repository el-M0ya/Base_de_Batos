import { useParams } from 'react-router-dom';
import { ApiError } from '../../../shared/api/apiError';
import { useRoutineDetail } from '../api/useRoutines';
import { useExercises } from '../../exercises/api/useExercises';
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

  const isMissingRoutine =
    routineQuery.error instanceof ApiError && routineQuery.error.status === 404;
  const state =
    routineQuery.isLoading || validationsQuery.isLoading
      ? 'loading'
      : routineQuery.isError || validationsQuery.isError
        ? isMissingRoutine
          ? 'not-found'
          : 'error'
        : routineQuery.data === undefined
          ? 'not-found'
          : 'ready';

  return (
    <RoutineDetailView
      routine={routineQuery.data}
      exercises={exercisesQuery.data ?? []}
      muscleGroups={muscleGroupsQuery.data ?? []}
      validations={validationsQuery.data ?? []}
      state={state}
      isRetrying={routineQuery.isFetching || validationsQuery.isFetching}
      onRetry={() => {
        void routineQuery.refetch();
        void validationsQuery.refetch();
      }}
    />
  );
}
