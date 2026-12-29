import { ApiError } from '../../../shared/api/apiError';
import { intlLocale } from '../../../shared/i18n/locale';
import { messages } from '../../../shared/i18n/messages';
import type { RoutineExerciseType } from '../../../shared/types/routine';
import { ROUTINE_GENERATION_ERROR_CODES as CODES } from './types';

const t = messages.routineGeneration;

/**
 * Backend message when the strategy cannot fill one exercise type (CA-06),
 * e.g. "Not enough flexibilidad exercises: 3 required by the proportions, …".
 */
const NOT_ENOUGH_EXERCISES = /Not enough (fuerza|cardio|flexibilidad) exercises/;

/** Exercise type the backend could not fill, or `undefined` for any other error. */
function missingExerciseType(error: ApiError): RoutineExerciseType | undefined {
  if (error.status !== 422) return undefined;
  const match = NOT_ENOUGH_EXERCISES.exec(error.message);
  return match?.[1] as RoutineExerciseType | undefined;
}

/**
 * Chooses the message shown when generating a routine fails.
 *
 * @remarks
 * The "not enough exercises" error names its type in Spanish, because the
 * trainer fixes it by lowering that type's proportion. Other errors are
 * read by code, then by HTTP status, so a response without a code still
 * gets a useful message.
 *
 * @param error - Whatever the generation request threw.
 * @returns A user-facing Spanish message, never technical details.
 */
export function routineGenerationErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return t.errors.generateFailed;
  if (error.isNetworkError()) return messages.common.networkError;

  const missingType = missingExerciseType(error);
  if (missingType !== undefined) {
    return t.errors.notEnoughExercises(
      messages.exerciseTypes[missingType].toLocaleLowerCase(intlLocale),
    );
  }

  if (error.code === CODES.permissionDenied || error.status === 403) return t.errors.forbidden;
  if (error.status === 404) return t.errors.programNotFound;
  if (error.code === CODES.businessRule || error.status === 409) return t.errors.noExercises;
  if (
    error.code === CODES.invalidInput ||
    error.code === CODES.validation ||
    error.status === 422
  ) {
    return t.errors.invalidParameters;
  }
  return t.errors.generateFailed;
}
