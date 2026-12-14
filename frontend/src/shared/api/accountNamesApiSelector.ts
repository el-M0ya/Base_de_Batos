import { accountNamesApi } from './accountNamesApi';
import { accountNamesApiMock } from './accountNamesApi.mock';
import type { AccountNamesApi } from '../types/accountName';

/**
 * Selects the real or in-memory implementation.
 *
 * @returns The API implementation configured for the current environment.
 */
export function getAccountNamesApi(): AccountNamesApi {
  return import.meta.env.VITE_API_MODE === 'real' ? accountNamesApi : accountNamesApiMock;
}
