import type { RoutineSummary } from '../../../shared/types/routine';

/** How many of the trainer's routines are in each status shown on the dashboard. */
export interface RoutineCounts {
  pending: number;
  approved: number;
  rejected: number;
}

/**
 * Counts the routines waiting for review, approved and rejected.
 *
 * @remarks
 * Drafts and replaced routines are left out: neither needs the trainer's
 * attention on the home page.
 *
 * @param routines - The trainer's routines.
 */
export function countRoutines(routines: readonly RoutineSummary[]): RoutineCounts {
  const count = (status: RoutineSummary['status']) =>
    routines.filter((routine) => routine.status === status).length;
  return {
    pending: count('PENDING_REVIEW'),
    approved: count('APPROVED'),
    rejected: count('REJECTED'),
  };
}

/**
 * The newest routines first, by creation date.
 *
 * @param routines - The trainer's routines, in any order.
 * @param limit - How many to keep.
 */
export function newestRoutines(
  routines: readonly RoutineSummary[],
  limit: number,
): RoutineSummary[] {
  return [...routines]
    .sort((first, second) => second.creationDate.localeCompare(first.creationDate))
    .slice(0, limit);
}
