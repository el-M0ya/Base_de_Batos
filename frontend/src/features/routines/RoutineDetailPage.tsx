import { useParams } from 'react-router-dom';
import { RoutineDetailView } from './RoutineDetailView';
import { useRoutine } from './useRoutine';

/** Page entry point for a single routine detail. */
export function RoutineDetailPage() {
  const { id } = useParams<{ id: string }>();
  const routineId = id ? Number(id) : NaN;
  const routineQuery = useRoutine(routineId);

  return (
    <RoutineDetailView
      routine={routineQuery.data ?? null}
      loading={routineQuery.isLoading}
      error={routineQuery.error ?? null}
    />
  );
}
