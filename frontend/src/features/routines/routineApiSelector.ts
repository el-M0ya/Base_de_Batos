import { routineApi } from './routineApi';
import { routineApiMock } from './routineApi.mock';
import type { RoutineApi } from './types';

/** Selects the routine data source using the feature environment setting. */
export function getRoutineApi(): RoutineApi {
  const mode = import.meta.env.VITE_ROUTINE_API;
  const baseUrl = import.meta.env.VITE_API_BASE_URL;

  if (mode === 'mock' || (mode !== 'real' && baseUrl === undefined)) {
    return routineApiMock;
  }

  return routineApi;
}
