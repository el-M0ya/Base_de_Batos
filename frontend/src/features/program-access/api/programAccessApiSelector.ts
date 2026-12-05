import { programAccessApi } from './programAccessApi';
import { programAccessApiMock } from './programAccessApi.mock';
import type { ProgramAccessApi } from './types';

/**
 * Selects the real or in-memory program-access API for the current environment.
 *
 * @returns The implementation configured through `VITE_API_MODE`.
 */
export function getProgramAccessApi(): ProgramAccessApi {
  return import.meta.env.VITE_API_MODE === 'real' ? programAccessApi : programAccessApiMock;
}
