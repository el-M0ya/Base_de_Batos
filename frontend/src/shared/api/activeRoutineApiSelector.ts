import { activeRoutineApi } from './activeRoutineApi';
import { activeRoutineApiMock } from './activeRoutineApi.mock';
import type { ActiveRoutineApi } from '../types/activeRoutine';

/**
 * Selects the real or in-memory active routine API for the current environment.
 *
 * @returns The implementation configured through `VITE_API_MODE`.
 */
export function getActiveRoutineApi(): ActiveRoutineApi {
  return import.meta.env.VITE_API_MODE === 'real' ? activeRoutineApi : activeRoutineApiMock;
}
