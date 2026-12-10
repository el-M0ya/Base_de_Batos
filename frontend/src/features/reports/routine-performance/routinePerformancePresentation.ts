/** Completion rates above this fraction use the success color in REP-04. */
export const ROUTINE_COMPLETION_SUCCESS_THRESHOLD = 0.8;

/** Returns the shared badge color for a routine completion rate. */
export function getRoutineCompletionTone(rate: number): 'success' | 'info' {
  return rate > ROUTINE_COMPLETION_SUCCESS_THRESHOLD ? 'success' : 'info';
}
