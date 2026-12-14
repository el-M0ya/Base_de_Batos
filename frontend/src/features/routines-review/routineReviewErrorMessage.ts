import { ApiError } from '../../shared/api/apiError';
import { messages } from '../../shared/i18n/messages';

const t = messages.routineReview.errors;

/**
 * Maps a backend error to a user-friendly Spanish message for routine review actions.
 *
 * @param error - The error thrown by the API (ApiError, network Error, or unknown).
 * @returns Localized message for the UI.
 */
export function routineReviewErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    // Specific error codes take precedence over HTTP status.
    switch (error.code) {
      case 'PERMISSION_DENIED':
        return t.forbidden;
      case 'ROUTINE_NOT_FOUND':
      case 'NOT_FOUND':
        return t.notFound;
      case 'ALREADY_REVIEWED':
      case 'CONFLICT':
        return t.conflict;
      case 'INVALID_DECISION':
      case 'VALIDATION_ERROR':
        return t.invalid;
    }
    // Fallback on HTTP status for codes we don't handle specifically.
    switch (error.status) {
      case 403:
        return t.forbidden;
      case 404:
        return t.notFound;
      case 409:
        return t.conflict;
      case 422:
        return t.invalid;
      case 500:
      case 502:
      case 503:
        return t.serverError;
    }
  }
  if (error instanceof Error) {
    // Network errors (status 0 in ApiError) or unexpected errors.
    if ('status' in error && (error as { status?: number }).status === 0) {
      return messages.common.networkError;
    }
  }
  // Unknown error — hide details, show generic message.
  return t.serverError;
}
