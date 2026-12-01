import { useRoutineDetail } from './useRoutines';
import { useExercises } from '../exercises/useExercises';
import { useMuscleGroups } from '../../shared/hooks/useMuscleGroups';
import { RoutineDetailView } from './RoutineDetailView';

/** Loads one routine and the optional catalogs used to resolve its identifiers. */
export interface RoutineDetailContainerProps {
  routineId: string;
}

/** Coordinates routine and catalog queries for the detail view. */
export function RoutineDetailContainer({ routineId }: RoutineDetailContainerProps) {
  const routineQuery = useRoutineDetail(routineId);
  const exercisesQuery = useExercises();
  const muscleGroupsQuery = useMuscleGroups();

  const state = routineQuery.isLoading
    ? 'loading'
    : routineQuery.isError
      ? 'error'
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
