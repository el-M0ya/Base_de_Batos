import { useState } from 'react';
import { useAuth } from '../../shared/auth/useAuth';
import { useAccountNames } from '../../shared/hooks/useAccountNames';
import { useAuthorizedRoutinePrograms } from '../../shared/hooks/useAuthorizedRoutinePrograms';
import type { RoutineDecision, RoutineSummary } from '../../shared/types/routine';
import { usePendingReviews, useReplaceRoutine, useReviewRoutine } from './api/useRoutineReview';
import { RoutineReviewView } from './RoutineReviewView';

/** Coordinates routine review data and actions for the presentational view. */
export function RoutineReviewPage() {
  const { user } = useAuth();
  const canValidate = user?.capabilities.can_validate === true;
  const pendingQuery = usePendingReviews();
  const routines = pendingQuery.data ?? [];
  const creatorNames = useAccountNames(routines.map((routine) => routine.idTrainerCreator));
  const programsQuery = useAuthorizedRoutinePrograms();
  const programNames = new Map(
    (programsQuery.data ?? []).map((program) => [program.id, program.name]),
  );
  const reviewMutation = useReviewRoutine();
  const replaceMutation = useReplaceRoutine();
  const [selectedRoutine, setSelectedRoutine] = useState<{
    id: number;
    status: string;
  } | null>(null);

  function handleReview(routine: RoutineSummary) {
    if (!canValidate) return;
    setSelectedRoutine({ id: routine.id, status: routine.status });
  }

  async function handleSubmitDecision(decision: RoutineDecision, observations: string) {
    if (selectedRoutine === null) return;
    try {
      await reviewMutation.mutateAsync({
        id: selectedRoutine.id,
        input: { decision, observations },
      });
      setSelectedRoutine(null);
    } catch {
      // Error is surfaced via mutation.error
    }
  }

  return (
    <RoutineReviewView
      routines={routines}
      creatorNames={creatorNames}
      programNames={programNames}
      isLoading={pendingQuery.isLoading}
      hasLoadError={pendingQuery.error !== null && pendingQuery.error !== undefined}
      canValidate={canValidate}
      selectedRoutine={selectedRoutine}
      onReview={handleReview}
      onCloseDecision={() => setSelectedRoutine(null)}
      onSubmitDecision={handleSubmitDecision}
      isSubmitting={reviewMutation.isPending || replaceMutation.isPending}
      backendError={reviewMutation.error ?? replaceMutation.error ?? null}
    />
  );
}
