import type { UserAccount, UserApiResult } from '../../../shared/types/users';
import type { UsersApi } from './types';

/** Why the real adapter cannot answer yet. */
const NOT_CONNECTED = 'The real users API adapter is not connected yet.';

/**
 * Real HTTP implementation of the users API.
 *
 * @remarks
 * Placeholder kept from the first version of the feature: every call throws.
 * The next step of this change connects it to `/users`.
 */
export const usersApi: UsersApi = {
  /** Not connected yet. */
  listUsers(): Promise<UserApiResult<UserAccount[]>> {
    return Promise.reject(new Error(NOT_CONNECTED));
  },
  /** Not connected yet. */
  createUser(): Promise<UserApiResult<UserAccount>> {
    return Promise.reject(new Error(NOT_CONNECTED));
  },
  /** Not connected yet. */
  updateUser(): Promise<UserApiResult<UserAccount>> {
    return Promise.reject(new Error(NOT_CONNECTED));
  },
  /** Not connected yet. */
  deactivateUser(): Promise<UserApiResult<void>> {
    return Promise.reject(new Error(NOT_CONNECTED));
  },
};
