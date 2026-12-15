import type { RoutineStatus, RoutineSummary } from '../../../shared/types/routine';

/** Status chip value: one routine status, or every status. */
export type RoutineStatusFilter = RoutineStatus | 'ALL';

/** Order of the status chips: what a trainer usually looks for first. */
export const ROUTINE_STATUS_FILTER_ORDER: readonly RoutineStatus[] = [
  'PENDING_REVIEW',
  'APPROVED',
  'REJECTED',
  'DRAFT',
  'REPLACED',
];

/**
 * Keeps the routines of one program; an empty `programId` keeps them all.
 *
 * @param routines - Routines of every authorized program.
 * @param programId - Selected program id as text, or `''` for all programs.
 */
export function routinesOfProgram(
  routines: readonly RoutineSummary[],
  programId: string,
): RoutineSummary[] {
  return programId === ''
    ? [...routines]
    : routines.filter((routine) => String(routine.idWorkoutProgram) === programId);
}

/**
 * Counts routines per status, for the counters on the status chips.
 *
 * @param routines - Routines already filtered by program.
 */
export function countRoutinesByStatus(
  routines: readonly RoutineSummary[],
): Record<RoutineStatus, number> {
  const counts: Record<RoutineStatus, number> = {
    DRAFT: 0,
    PENDING_REVIEW: 0,
    APPROVED: 0,
    REJECTED: 0,
    REPLACED: 0,
  };
  for (const routine of routines) {
    counts[routine.status] += 1;
  }
  return counts;
}

/**
 * Keeps the routines with the chosen status, newest first (ties: highest id first).
 *
 * @param routines - Routines already filtered by program.
 * @param status - Chosen status chip.
 */
export function visibleRoutines(
  routines: readonly RoutineSummary[],
  status: RoutineStatusFilter,
): RoutineSummary[] {
  return routines
    .filter((routine) => status === 'ALL' || routine.status === status)
    .sort(
      (first, second) =>
        second.creationDate.localeCompare(first.creationDate) || second.id - first.id,
    );
}
