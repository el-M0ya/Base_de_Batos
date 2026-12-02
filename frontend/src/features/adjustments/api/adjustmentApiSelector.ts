import { adjustmentApi } from './adjustmentApi';
import { adjustmentApiMock } from './adjustmentApi.mock';
import type { AdjustmentApi } from './types';

/**
 * Selects the real or in-memory adjustment API for the current environment.
 *
 * @returns The implementation configured through `VITE_API_MODE`.
 */
export function getAdjustmentApi(): AdjustmentApi {
  return import.meta.env.VITE_API_MODE === 'real' ? adjustmentApi : adjustmentApiMock;
}
