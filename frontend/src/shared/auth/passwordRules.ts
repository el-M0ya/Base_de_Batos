/**
 * Rules and error codes of `POST /auth/change-password`, as the backend
 * checks them. Shared by the change password form, its error messages and the
 * mock API, so all of them agree. No imports, so both API files can use it.
 */

/** Fewest characters a new password may have. */
export const PASSWORD_MIN_LENGTH = 8;

/** Most characters a new password may have. */
export const PASSWORD_MAX_LENGTH = 256;

/** Error codes of `POST /auth/change-password`. */
export const CHANGE_PASSWORD_ERROR_CODES = {
  /** The current password is wrong (HTTP 400, so the session is kept). */
  invalidCurrentPassword: 'INVALID_CURRENT_PASSWORD',
  /** The new password is too short, too long or equal to the current one (HTTP 422). */
  invalidInput: 'INVALID_INPUT',
} as const;
