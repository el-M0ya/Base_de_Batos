import { ApiError } from '../../../shared/api/apiError';
import { messages } from '../../../shared/i18n/messages';
import { ROUTINE_ASSIGNMENT_ERROR_CODES as CODES } from './types';

const t = messages.routineAssignment.errors;

/** Reads `details.resource` of a 404 (`"routine"` or `"client"`), if present. */
function missingResource(details: unknown): string | undefined {
  if (typeof details !== 'object' || details === null || !('resource' in details)) {
    return undefined;
  }
  return typeof details.resource === 'string' ? details.resource : undefined;
}

/** Message for a specific error code, or `undefined` when the code is unknown. */
function messageForCode(error: ApiError): string | undefined {
  switch (error.code) {
    case CODES.notEnrolled:
      return t.notEnrolled;
    case CODES.duplicate:
      return t.duplicate;
    case CODES.notFound:
      return missingResource(error.details) === 'client' ? t.clientNotFound : t.routineNotFound;
    case CODES.invalidInput:
      return t.invalidDateRange;
    case CODES.validation:
      return t.invalidDate;
    case CODES.forbidden:
      return t.forbidden;
    default:
      return undefined;
  }
}

/**
 * Chooses the message shown when assigning a routine fails.
 *
 * @remarks
 * The backend's stable code wins. Both rule violations are 409s, so only the
 * code tells "not enrolled" from "duplicate"; a 404 names the missing
 * resource in `details`. Without a known code the HTTP status decides, and a
 * 409 is read as a duplicate, the more common case.
 *
 * @param error - Whatever the mutation threw.
 * @returns A user-facing Spanish message, never technical details.
 */
export function routineAssignmentErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return t.createFailed;
  if (error.isNetworkError()) return messages.common.networkError;

  const byCode = messageForCode(error);
  if (byCode !== undefined) return byCode;

  switch (error.status) {
    case 403:
      return t.forbidden;
    case 404:
      return t.routineNotFound;
    case 409:
      return t.duplicate;
    case 422:
      return t.invalidAssignment;
    default:
      return t.createFailed;
  }
}
