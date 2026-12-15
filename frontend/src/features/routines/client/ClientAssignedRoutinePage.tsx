import { ApiError } from '../../../shared/api/apiError';
import { EmptyState } from '../../../shared/components/feedback/EmptyState';
import { ErrorState } from '../../../shared/components/feedback/ErrorState';
import { LoadingState } from '../../../shared/components/feedback/LoadingState';
import { useAuth } from '../../../shared/auth/useAuth';
import { useAccountNames } from '../../../shared/hooks/useAccountNames';
import { useMuscleGroups } from '../../../shared/hooks/useMuscleGroups';
import { messages } from '../../../shared/i18n/messages';
import { useExercises } from '../../../shared/hooks/useExercises';
import { useClientAssignments } from '../../routine-assignment/api/useRoutineAssignment';
import { findActiveAssignmentId } from '../../training-sessions/api/activeAssignment';
import { ClientAssignedRoutineView } from './ClientAssignedRoutineView';
import { useClientActiveRoutine } from '../api/useRoutines';

const t = messages.clientAssignedRoutine;

/** Entry point for the client-only active assigned-routine screen. */
export function ClientAssignedRoutinePage() {
  const { user } = useAuth();
  const clientId = user?.id;
  const routineQuery = useClientActiveRoutine(clientId);
  // A client reads its own assignments: the trainer scope does not apply, so
  // ask with the unscoped administrator view (the server answers by token).
  const assignmentsQuery = useClientAssignments('administrator', clientId ?? '');
  const exercisesQuery = useExercises();
  const muscleGroupsQuery = useMuscleGroups();
  const activeAssignmentId = findActiveAssignmentId(routineQuery.data?.id, assignmentsQuery.data);
  const activeAssignment = assignmentsQuery.data?.find(
    (assignment) => assignment.id === activeAssignmentId,
  );
  const creatorId = routineQuery.data?.idTrainerCreator;
  const accountNames = useAccountNames(creatorId === undefined ? [] : [creatorId]);
  const assignmentStatus = assignmentsQuery.isLoading
    ? 'loading'
    : assignmentsQuery.isError
      ? 'error'
      : 'ready';

  const retry = () => {
    void Promise.all([
      routineQuery.refetch(),
      assignmentsQuery.refetch(),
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
      creatorName={accountNames.get(routineQuery.data.idTrainerCreator)}
      assignmentPeriod={activeAssignment}
      activeAssignmentId={activeAssignmentId}
      assignmentStatus={assignmentStatus}
      onAssignmentRetry={() => void assignmentsQuery.refetch()}
      isAssignmentRetrying={assignmentsQuery.isFetching}
      role={user?.role}
      exercises={exercisesQuery.data ?? []}
      muscleGroups={muscleGroupsQuery.data ?? []}
    />
  );
}
