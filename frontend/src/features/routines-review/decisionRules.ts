import type { RoutineDecision } from '../../shared/types/routine';

/** Whether the given decision is a rejection (requires observations). */
export function isRejectionDecision(decision: RoutineDecision): boolean {
  return decision === 'REJECTED';
}

/**
 * Whether a decision can be submitted.
 *
 * @param observationsRequired - True when the decision is a rejection.
 * @param hasObservations - True when the user has entered observations.
 * @returns True if the decision can be submitted.
 */
export function canSubmitDecision(
  observationsRequired: boolean,
  hasObservations: boolean,
): boolean {
  return !observationsRequired || hasObservations;
}
