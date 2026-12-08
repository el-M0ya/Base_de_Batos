import { reportsApi } from './reportsApi';
import { reportsApiMock } from './reportsApi.mock';
import type { ReportsApi } from './reportsApi';

/**
 * Selects the real or in-memory reporting API for the current environment.
 *
 * @returns The implementation configured through `VITE_API_MODE`.
 */
export function getReportsApi(): ReportsApi {
  return import.meta.env.VITE_API_MODE === 'real' ? reportsApi : reportsApiMock;
}
