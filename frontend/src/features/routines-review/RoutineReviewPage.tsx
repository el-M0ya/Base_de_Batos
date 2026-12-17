import { useState } from 'react';
import { useAuth } from '../../shared/auth/useAuth';
import { useAccountNames } from '../../shared/hooks/useAccountNames';
import { useAuthorizedRoutinePrograms } from '../../shared/hooks/useAuthorizedRoutinePrograms';
import type { RoutineDecision, RoutineSummary } from '../../shared/types/routine';
import { usePendingReviews, useReviewRoutine } from './api/useRoutineReview';
import { RoutineReviewView, type ReviewSessionCounts } from './RoutineReviewView';

/**
 * Coordinates routine review data and actions for the presentational view.
 *
 * @remarks
 * Reviewers only approve or reject with observations (ADR-004): the creator
 * fixes and resubmits a rejected routine, so this screen has no replacement form.
 */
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
  // Decisions made since the screen was opened; the backend has no per-reviewer totals.
  const [counts, setCounts] = useState<ReviewSessionCounts>({ APPROVED: 0, REJECTED: 0 });
  const [lastDecision, setLastDecision] = useState<RoutineDecision | null>(null);
  const [selectedRoutine, setSelectedRoutine] = useState<{
    id: number;
    status: string;
  } | null>(null);

  function handleReview(routine: RoutineSummary) {
    if (!canValidate) return;
    reviewMutation.reset();
    setSelectedRoutine({ id: routine.id, status: routine.status });
  }

  async function handleSubmitDecision(decision: RoutineDecision, observations: string) {
    if (selectedRoutine === null) return;
    try {
      await reviewMutation.mutateAsync({
        id: selectedRoutine.id,
        input: { decision, observations },
      });
      setCounts((previous) => ({ ...previous, [decision]: previous[decision] + 1 }));
      setLastDecision(decision);
      setSelectedRoutine(null);
    } catch {
      // Error is surfaced via mutation.error
    }
  }

  return (
    <RoutineReviewView
      counts={counts}
      lastDecision={lastDecision}
      onDismissLastDecision={() => setLastDecision(null)}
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
      isSubmitting={reviewMutation.isPending}
      backendError={reviewMutation.error ?? null}
    />
  );
}
