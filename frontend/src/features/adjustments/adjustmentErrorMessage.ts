import { ApiError } from '../../shared/api/apiError';
import { messages } from '../../shared/i18n/messages';
import { ADJUSTMENT_ERROR_CODES as CODES } from './types';

const t = messages.adjustments.errors;

/** Operation that failed; it decides the fallback when the code is unknown. */
export type AdjustmentAction = 'create' | 'resolve';

/** Spanish text for each error code the adjustment API can report. */
const MESSAGE_BY_CODE: Readonly<Record<string, string>> = {
  [CODES.pendingRequestExists]: t.pendingRequestExists,
  [CODES.routineNotAssigned]: t.routineNotAssigned,
  [CODES.trainerNotFound]: t.trainerNotFound,
  [CODES.trainerMismatch]: t.trainerMismatch,
  [CODES.requestNotOpen]: t.requestNotOpen,
  [CODES.requestNotFound]: t.requestNotFound,
  [CODES.invalidResultingRoutine]: t.invalidResultingRoutine,
  [CODES.invalidInput]: t.invalidInput,
};

/**
 * Chooses the message shown when creating or resolving a request fails.
 *
 * @remarks
 * The specific error code wins. When the backend sends a generic code (for
 * example `PERMISSION_DENIED`) or none, the HTTP status decides, read in the
 * context of the action: a 409 on create is rule R12, while a 409 on resolve
 * means the request is already closed.
 *
 * @param error - Whatever the mutation threw.
 * @param action - Operation that failed.
 * @returns A user-facing Spanish message, never technical details.
 */
export function adjustmentErrorMessage(error: unknown, action: AdjustmentAction): string {
  const fallback = action === 'create' ? t.createFailed : t.resolveFailed;
  if (!(error instanceof ApiError)) return fallback;
  if (error.isNetworkError()) return messages.common.networkError;

  const byCode = error.code === undefined ? undefined : MESSAGE_BY_CODE[error.code];
  if (byCode !== undefined) return byCode;

  switch (error.status) {
    case 403:
      return action === 'create' ? t.routineNotAssigned : t.trainerMismatch;
    case 404:
      return action === 'create' ? t.routineNotAssigned : t.requestNotFound;
    case 409:
      return action === 'create' ? t.pendingRequestExists : t.requestNotOpen;
    case 422:
      return t.invalidInput;
    default:
      return fallback;
  }
}
