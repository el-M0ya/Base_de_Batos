import { useParams } from 'react-router-dom';
import { ApiError } from '../../shared/api/apiError';
import { useRoutineDetail } from './useRoutines';
import { useExercises } from '../exercises/useExercises';
import { useMuscleGroups } from '../../shared/hooks/useMuscleGroups';
import { RoutineDetailView } from './RoutineDetailView';

/** Coordinates routine and catalog queries for the detail view. */
export function RoutineDetailContainer() {
  const { id } = useParams<{ id: string }>();
  const routineQuery = useRoutineDetail(id);
  const exercisesQuery = useExercises();
  const muscleGroupsQuery = useMuscleGroups();

  const isMissingRoutine =
    routineQuery.error instanceof ApiError && routineQuery.error.status === 404;
  const state = routineQuery.isLoading
    ? 'loading'
    : routineQuery.isError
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
      state={state}
      isRetrying={routineQuery.isFetching}
      onRetry={() => {
        void routineQuery.refetch();
      }}
    />
  );
}
