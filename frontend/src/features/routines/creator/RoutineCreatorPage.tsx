import { usePendingRoutines } from '../api/useRoutines';
import { RoutineCreatorView } from './RoutineCreatorView';

/** Page entry point for the trainer creator to view and resubmit their own routines. */
export function RoutineCreatorPage() {
  const routinesQuery = usePendingRoutines();

  return (
    <RoutineCreatorView
      routines={routinesQuery.data ?? []}
      loading={routinesQuery.isLoading}
      error={routinesQuery.error ?? null}
    />
  );
}
