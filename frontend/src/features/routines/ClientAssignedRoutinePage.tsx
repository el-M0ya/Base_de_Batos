import { ApiError } from '../../shared/api/apiError';
import { EmptyState } from '../../shared/components/EmptyState';
import { ErrorState } from '../../shared/components/ErrorState';
import { LoadingState } from '../../shared/components/LoadingState';
import { useAuth } from '../../shared/auth/useAuth';
import { useMuscleGroups } from '../../shared/hooks/useMuscleGroups';
import { messages } from '../../shared/i18n/messages';
import { useExercises } from '../exercises/useExercises';
import { ClientAssignedRoutineView } from './ClientAssignedRoutineView';
import { useClientActiveRoutine } from './useRoutines';

const t = messages.clientAssignedRoutine;

/** Entry point for the client-only active assigned-routine screen. */
export function ClientAssignedRoutinePage() {
  const { user } = useAuth();
  const clientId = user?.id;
  const routineQuery = useClientActiveRoutine(clientId);
  const exercisesQuery = useExercises();
  const muscleGroupsQuery = useMuscleGroups();

  const retry = () => {
    void Promise.all([
      routineQuery.refetch(),
      exercisesQuery.refetch(),
      muscleGroupsQuery.refetch(),
    ]);
  };

  if (clientId === undefined || clientId.trim() === '') {
    return <ErrorState title={t.identityErrorTitle} description={t.identityErrorDescription} />;
  }

  if (routineQuery.isLoading) {
    return <LoadingState message={t.loading} />;
  }

  if (
    routineQuery.isError &&
    routineQuery.error instanceof ApiError &&
    routineQuery.error.status === 404
  ) {
    return <EmptyState title={t.emptyTitle} description={t.emptyDescription} />;
  }

  if (routineQuery.isError || routineQuery.data === undefined) {
    return (
      <ErrorState
        onRetry={retry}
        isRetrying={
          routineQuery.isFetching || exercisesQuery.isFetching || muscleGroupsQuery.isFetching
        }
      />
    );
  }

  return (
    <ClientAssignedRoutineView
      routine={routineQuery.data}
      exercises={exercisesQuery.data ?? []}
      muscleGroups={muscleGroupsQuery.data ?? []}
    />
  );
}
