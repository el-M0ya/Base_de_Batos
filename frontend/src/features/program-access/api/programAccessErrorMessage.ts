import { ApiError } from '../../../shared/api/apiError';
import { messages } from '../../../shared/i18n/messages';
import { PROGRAM_ACCESS_ERROR_CODES as CODES } from './types';

const t = messages.programAccess.errors;

/** Operation that failed; it decides how a code or status reads. */
export type ProgramAccessAction =
  'createAuthorization' | 'updateAuthorization' | 'deleteAuthorization' | 'createEnrollment';

/** Message when nothing more specific is known. */
const FALLBACK_BY_ACTION: Readonly<Record<ProgramAccessAction, string>> = {
  createAuthorization: t.createAuthorizationFailed,
  updateAuthorization: t.updateAuthorizationFailed,
  deleteAuthorization: t.deleteAuthorizationFailed,
  createEnrollment: t.createEnrollmentFailed,
};

/** Message for a specific error code, or `undefined` when the code is unknown. */
function messageForCode(code: string | undefined, isEnrollment: boolean): string | undefined {
  switch (code) {
    case CODES.duplicate:
      return isEnrollment ? t.duplicateEnrollment : t.duplicateAuthorization;
    case CODES.referenceNotFound:
      return isEnrollment ? t.enrollmentReferenceNotFound : t.authorizationReferenceNotFound;
    case CODES.invalidDate:
      return t.invalidDate;
    case CODES.invalidDateRange:
      return t.invalidDateRange;
    case CODES.authorizationNotFound:
      return t.authorizationNotFound;
    default:
      return undefined;
  }
}

/**
 * Chooses the message shown when an authorization or enrollment operation fails.
 *
 * @remarks
 * The specific error code wins (the in-memory API sends one). The backend
 * currently sends only the status, read in the context of the action: a 404
 * on an enrollment is an unknown client or program, while on an authorization
 * it means the record no longer exists. A 422 on an authorization can be a
 * date error or an unknown trainer or program (foreign key), so its message
 * covers both.
 *
 * @param error - Whatever the mutation threw.
 * @param action - Operation that failed.
 * @returns A user-facing Spanish message, never technical details.
 */
export function programAccessErrorMessage(error: unknown, action: ProgramAccessAction): string {
  const fallback = FALLBACK_BY_ACTION[action];
  if (!(error instanceof ApiError)) return fallback;
  if (error.isNetworkError()) return messages.common.networkError;

  const isEnrollment = action === 'createEnrollment';
  const byCode = messageForCode(error.code, isEnrollment);
  if (byCode !== undefined) return byCode;

  switch (error.status) {
    case 403:
      return t.forbidden;
    case 404:
      return isEnrollment ? t.enrollmentReferenceNotFound : t.authorizationNotFound;
    case 409:
      return isEnrollment ? t.duplicateEnrollment : t.duplicateAuthorization;
    case 422:
      return isEnrollment ? t.invalidEnrollment : t.invalidAuthorization;
    default:
      return fallback;
  }
}
