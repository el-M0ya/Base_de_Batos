import { ApiError } from '../api/apiError';
import { messages } from './messages';

const t = messages.routineSubmit.errors;

/**
 * Chooses the message shown when sending a routine to review fails.
 *
 * @remarks
 * Read by HTTP status: the backend answers 403 when the user is not the
 * creator, 404 when the routine is gone and 422 when it is no longer a draft.
 *
 * @param error - Whatever the request threw.
 * @returns A user-facing Spanish message.
 */
export function routineSubmitErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return t.failed;
  if (error.isNetworkError()) return messages.common.networkError;
  switch (error.status) {
    case 403:
      return t.forbidden;
    case 404:
      return t.notFound;
    case 409:
    case 422:
      return t.notDraft;
    default:
      return t.failed;
  }
}
