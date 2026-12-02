import { routineApi, type RoutineApi } from './routines';
import { routineApiMock } from './routines.mock';

/**
 * Selects the real or in-memory routine implementation.
 *
 * @remarks
 * When `VITE_API_MODE=real` the FastAPI endpoints of E6-03/E7-03 are used;
 * otherwise the deterministic mock (`routines.mock.ts`) is returned. This keeps
 * the frontend runnable before the backend contract is fully deployed and lets
 * the static GitHub Pages demo work without a backend.
 */
export function getRoutineApi(): RoutineApi {
  return import.meta.env.VITE_API_MODE === 'real' ? routineApi : routineApiMock;
}
