import { reportsApi } from './reportsApi';
import { reportsApiMock } from './reportsApi.mock';
import type { ReportsApi } from './types';

/** Selects the real or in-memory reports API for the current environment. */
export function getReportsApi(): ReportsApi {
  return import.meta.env.VITE_API_MODE === 'real' ? reportsApi : reportsApiMock;
}
