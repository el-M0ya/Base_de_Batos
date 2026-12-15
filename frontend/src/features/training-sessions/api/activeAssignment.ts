/** Minimal assignment shape used to locate the active assignment. */
export interface ActiveAssignmentMatch {
  id: string;
  routineId: string;
}

/** Finds the active assignment by routine id, never by list position. */
export function findActiveAssignmentId(
  routineId: number | null | undefined,
  assignments: readonly ActiveAssignmentMatch[] | undefined,
): string | null {
  if (routineId === null || routineId === undefined) return null;
  const assignment = assignments?.find((item) => item.routineId === String(routineId));
  return assignment?.id ?? null;
}
