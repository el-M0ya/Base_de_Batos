import { ApiError } from '../../../shared/api/apiError';
import { messages } from '../../../shared/i18n/messages';
import { EXERCISE_ERROR_CODES as CODES } from '../../../shared/types/exercise';

const t = messages.exercises.errors;

/** Operation that failed; it decides the texts when the code is generic. */
export type ExerciseAction = 'create' | 'reclassify' | 'update' | 'delete';

/**
 * Name of the conflicting exercise sent with a duplicate error
 * (`details.existing.name`), or `undefined` when it is missing.
 */
function existingName(details: unknown): string | undefined {
  if (typeof details !== 'object' || details === null || !('existing' in details)) {
    return undefined;
  }
  const existing = details.existing;
  if (typeof existing !== 'object' || existing === null || !('name' in existing)) {
    return undefined;
  }
  return typeof existing.name === 'string' ? existing.name : undefined;
}

/** Message shown when deleting an exercise fails; a 409 means a routine uses it. */
function deleteErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return t.deleteFailed;
  if (error.isNetworkError()) return messages.common.networkError;
  if (error.code === CODES.businessRule || error.status === 409) return t.inUse;
  if (error.code === CODES.exerciseNotFound || error.status === 404) return t.exerciseNotFound;
  if (error.status === 403) return t.deleteForbidden;
  return t.deleteFailed;
}

/**
 * Chooses the message shown when registering, changing or deleting an exercise fails.
 *
 * @remarks
 * The specific error code wins, then the HTTP status. A duplicate names the
 * exercise that already exists when the backend sends it. The backend's
 * messages are English and technical, so they are never shown.
 *
 * @param error - Whatever the mutation threw.
 * @param action - Operation that failed.
 * @returns A user-facing Spanish message.
 */
export function exerciseErrorMessage(error: unknown, action: ExerciseAction): string {
  if (action === 'delete') return deleteErrorMessage(error);
  const fallback = action === 'create' ? t.createFailed : t.updateFailed;
  if (!(error instanceof ApiError)) return fallback;
  if (error.isNetworkError()) return messages.common.networkError;

  if (error.code === CODES.duplicate || error.status === 409) {
    const name = existingName(error.details);
    return name === undefined ? t.duplicate : t.duplicateNamed(name);
  }
  if (error.code === CODES.muscleGroupNotFound) return t.muscleGroupNotFound;
  if (error.code === CODES.exerciseNotFound) return t.exerciseNotFound;

  switch (error.status) {
    case 403:
      if (action === 'create') return t.createForbidden;
      if (action === 'update') return t.updateForbidden;
      return t.forbidden;
    case 404:
      return action === 'create' ? t.muscleGroupNotFound : t.exerciseNotFound;
    case 422:
      return t.invalid;
    default:
      return fallback;
  }
}
