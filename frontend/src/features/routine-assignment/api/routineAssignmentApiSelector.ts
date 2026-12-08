import { routineAssignmentApi } from './routineAssignmentApi';
import { routineAssignmentApiMock } from './routineAssignmentApi.mock';
import type { RoutineAssignmentApi } from './types';

/**
 * Selects the real or in-memory routine assignment API for the current environment.
 *
 * @returns The implementation configured through `VITE_API_MODE`.
 */
export function getRoutineAssignmentApi(): RoutineAssignmentApi {
  return import.meta.env.VITE_API_MODE === 'real' ? routineAssignmentApi : routineAssignmentApiMock;
}
