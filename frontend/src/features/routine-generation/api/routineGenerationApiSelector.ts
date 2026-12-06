import { routineGenerationApi } from './routineGenerationApi';
import { routineGenerationApiMock } from './routineGenerationApi.mock';
import type { RoutineGenerationApi } from './types';

/**
 * Selects the real or in-memory generation lookups for the current environment.
 *
 * @returns The implementation configured through `VITE_API_MODE`.
 */
export function getRoutineGenerationApi(): RoutineGenerationApi {
  return import.meta.env.VITE_API_MODE === 'real' ? routineGenerationApi : routineGenerationApiMock;
}
