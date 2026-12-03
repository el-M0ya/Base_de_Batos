import { useParams } from 'react-router-dom';
import { RoutineDetailView } from './RoutineDetailView';
import { useRoutine } from './useRoutine';
import { useRoutineValidations } from '../routines-review/useRoutineReview';

/** Page entry point for a single routine detail. */
export function RoutineDetailPage() {
  const { id } = useParams<{ id: string }>();
  const routineId = id ? Number(id) : NaN;
  const routineQuery = useRoutine(routineId);
  const validationsQuery = useRoutineValidations(routineId);

  return (
    <RoutineDetailView
      routine={routineQuery.data ?? null}
      loading={routineQuery.isLoading || validationsQuery.isLoading}
      error={routineQuery.error ?? validationsQuery.error ?? null}
      validations={validationsQuery.data ?? []}
    />
  );
}
