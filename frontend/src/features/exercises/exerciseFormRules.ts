import { messages } from '../../shared/i18n/messages';
import type {
  ExerciseClassificationInput,
  ExerciseCreateInput,
  ExerciseUpdateInput,
} from '../../shared/types/exercise';

const t = messages.exercises;

/** Longest name the backend accepts. */
export const EXERCISE_NAME_MAX_LENGTH = 150;

/** Field errors of the exercise forms, by field. */
export interface ExerciseFormErrors {
  name?: string;
  muscleGroupId?: string;
  exerciseType?: string;
}

/** Values typed in the "Nuevo ejercicio" form. */
export interface NewExerciseValues extends ExerciseClassificationInput {
  name: string;
  description: string;
}

/**
 * Checks that the muscle group and type are chosen.
 *
 * @param input - Selected classification.
 * @returns The errors found; empty when valid.
 */
export function validateClassification(input: ExerciseClassificationInput): ExerciseFormErrors {
  const errors: ExerciseFormErrors = {};
  if (input.muscleGroupId.trim() === '') errors.muscleGroupId = t.form.muscleGroupRequired;
  if (input.exerciseType.trim() === '') errors.exerciseType = t.form.typeRequired;
  return errors;
}

/**
 * Checks a new exercise: a name of at most 150 characters plus a full classification.
 *
 * @param values - Values typed in the form.
 * @returns The errors found; empty when valid.
 */
export function validateNewExercise(values: NewExerciseValues): ExerciseFormErrors {
  const errors = validateClassification(values);
  const name = values.name.trim();
  if (name === '') errors.name = t.createForm.nameRequired;
  else if (name.length > EXERCISE_NAME_MAX_LENGTH) {
    errors.name = t.createForm.nameTooLong(EXERCISE_NAME_MAX_LENGTH);
  }
  return errors;
}

/**
 * Builds the request from valid form values: trimmed name and the
 * description only when something was written.
 *
 * @param values - Values typed in the form.
 * @returns The input for the create operation.
 */
export function toCreateInput(values: NewExerciseValues): ExerciseCreateInput {
  const description = values.description.trim();
  return {
    name: values.name.trim(),
    ...(description === '' ? {} : { description }),
    muscleGroupId: values.muscleGroupId,
    exerciseType: values.exerciseType,
  };
}

/** Values typed in the "Editar ejercicio" form. */
export type ExerciseUpdateValues = ExerciseUpdateInput;

/**
 * Checks an update: a name of at most 150 characters (the description is
 * optional and needs no validation).
 *
 * @param values - Values typed in the form.
 * @returns The errors found; empty when valid.
 */
export function validateUpdateExercise(values: ExerciseUpdateInput): ExerciseFormErrors {
  const errors: ExerciseFormErrors = {};
  const name = values.name.trim();
  if (name === '') errors.name = t.updateForm.nameRequired;
  else if (name.length > EXERCISE_NAME_MAX_LENGTH) {
    errors.name = t.updateForm.nameTooLong(EXERCISE_NAME_MAX_LENGTH);
  }
  return errors;
}

/**
 * Tells whether a set of form errors is empty.
 *
 * @param errors - Errors returned by a validator.
 * @returns `true` when there is nothing to fix.
 */
export function hasErrors(errors: ExerciseFormErrors): boolean {
  return Object.keys(errors).length > 0;
}
