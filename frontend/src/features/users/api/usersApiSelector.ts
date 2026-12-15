import type { UsersApi } from './types';
import { usersApi } from './usersApi';
import { usersApiMock } from './usersApi.mock';

/**
 * Selects the real or in-memory users API for the current environment.
 *
 * @returns The implementation configured through `VITE_API_MODE`.
 */
export function getUsersApi(): UsersApi {
  return import.meta.env.VITE_API_MODE === 'real' ? usersApi : usersApiMock;
}
