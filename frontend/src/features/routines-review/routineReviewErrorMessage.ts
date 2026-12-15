import { ApiError } from '../../shared/api/apiError';
import { messages } from '../../shared/i18n/messages';

const t = messages.routineReview.errors;

/**
 * Chooses the message shown when a review decision fails.
 *
 * @remarks
 * `POST /routines/{id}/review` only sends the generic codes, so the HTTP
 * status decides: 403 `PERMISSION_DENIED` (no validation authorization on the
 * program), 404 `RESOURCE_NOT_FOUND` and 422 `INVALID_INPUT` (the routine is
 * no longer pending, or a rejection has no observations).
 *
 * @param error - Whatever the mutation threw.
 * @returns A user-facing Spanish message, never technical details.
 */
export function routineReviewErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return t.serverError;
  if (error.isNetworkError()) return messages.common.networkError;

  switch (error.status) {
    case 403:
      return t.forbidden;
    case 404:
      return t.notFound;
    case 422:
      return t.invalid;
    default:
      return t.serverError;
  }
}
