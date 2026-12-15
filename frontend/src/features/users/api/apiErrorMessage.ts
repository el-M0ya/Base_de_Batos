import type { UserApiResult } from '../../../shared/types/users';

/**
 * Returns the error text of a users API result, or `null` when it succeeded.
 *
 * @param result - Result of a users API operation.
 * @returns The error message, or `null` if the operation succeeded.
 */
export function getApiErrorMessage(result: UserApiResult<unknown>): string | null {
  return result.ok ? null : result.error.message;
}
