import { ApiError } from '../../../shared/api/apiError';
import { CHANGE_PASSWORD_ERROR_CODES as CODES } from '../../../shared/auth/passwordRules';
import { messages } from '../../../shared/i18n/messages';

const t = messages.settings.changePassword.errors;

/**
 * Chooses the message shown when changing the password fails.
 *
 * @remarks
 * The error code wins; without one, the HTTP status decides. A 404 or 405
 * means the server does not have the endpoint yet (the backend issue is
 * pending, see docs/frontend/settings.md). A 401 ends the session in
 * `httpClient`, so the user is already on the login page when it happens.
 *
 * @param error - Whatever the mutation threw.
 * @returns A user-facing Spanish message, never technical details.
 */
export function changePasswordErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return t.failed;
  if (error.isNetworkError()) return messages.common.networkError;

  if (error.code === CODES.invalidCurrentPassword) return t.wrongCurrent;
  if (error.code === CODES.invalidInput) return t.invalidNew;

  switch (error.status) {
    case 400:
      return t.wrongCurrent;
    case 422:
      return t.invalidNew;
    case 404:
    case 405:
      return t.unavailable;
    default:
      return t.failed;
  }
}
